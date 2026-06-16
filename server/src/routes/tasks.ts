import { Router } from "express";
import { prisma } from "../prisma.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { asyncHandler, HttpError } from "../http.js";
import { createTaskSchema, updateTaskSchema, createCommentSchema } from "../validation.js";
import { assertProjectAccess, getUserWorkspaceId } from "../workspace.js";
import { logActivity } from "../activity.js";

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

const taskInclude = {
  assignee: true,
  createdBy: true,
  _count: { select: { comments: true } },
} as const;

type TaskWithRels = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  order: number;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  assignee: { id: string; name: string; avatarColor: string } | null;
  createdBy: { id: string; name: string; avatarColor: string };
  _count: { comments: number };
};

function serializeTask(t: TaskWithRels) {
  return {
    id: t.id,
    projectId: t.projectId,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    order: t.order,
    dueDate: t.dueDate,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    commentCount: t._count.comments,
    assignee: t.assignee
      ? { id: t.assignee.id, name: t.assignee.name, avatarColor: t.assignee.avatarColor }
      : null,
    createdBy: { id: t.createdBy.id, name: t.createdBy.name, avatarColor: t.createdBy.avatarColor },
  };
}

async function assertAssigneeInWorkspace(userId: string, assigneeId: string): Promise<void> {
  const workspaceId = await getUserWorkspaceId(userId);
  const membership = await prisma.membership.findFirst({ where: { userId: assigneeId, workspaceId } });
  if (!membership) throw new HttpError(400, "Assignee is not a member of this workspace");
}

// List tasks for a project.
tasksRouter.get(
  "/projects/:projectId/tasks",
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertProjectAccess(req.userId!, req.params.projectId);
    const tasks = await prisma.task.findMany({
      where: { projectId: req.params.projectId },
      orderBy: [{ status: "asc" }, { order: "asc" }],
      include: taskInclude,
    });
    res.json({ tasks: tasks.map(serializeTask) });
  })
);

// Create a task in a project.
tasksRouter.post(
  "/projects/:projectId/tasks",
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertProjectAccess(req.userId!, req.params.projectId);
    const input = createTaskSchema.parse(req.body);
    if (input.assigneeId) await assertAssigneeInWorkspace(req.userId!, input.assigneeId);

    const status = input.status ?? "TODO";
    const last = await prisma.task.findFirst({
      where: { projectId: req.params.projectId, status },
      orderBy: { order: "desc" },
    });
    const order = (last?.order ?? 0) + 1000;

    const task = await prisma.task.create({
      data: {
        projectId: req.params.projectId,
        title: input.title,
        description: input.description ?? "",
        status,
        priority: input.priority ?? "MEDIUM",
        assigneeId: input.assigneeId ?? null,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        createdById: req.userId!,
        order,
      },
      include: taskInclude,
    });

    await logActivity({
      projectId: req.params.projectId,
      userId: req.userId!,
      type: "TASK_CREATED",
      message: `created task "${task.title}"`,
      taskId: task.id,
    });
    res.status(201).json({ task: serializeTask(task) });
  })
);

async function loadTaskForUser(userId: string, taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new HttpError(404, "Task not found");
  await assertProjectAccess(userId, task.projectId);
  return task;
}

// Task detail (with comments).
tasksRouter.get(
  "/tasks/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    await loadTaskForUser(req.userId!, req.params.id);
    const task = await prisma.task.findUnique({ where: { id: req.params.id }, include: taskInclude });
    const comments = await prisma.comment.findMany({
      where: { taskId: req.params.id },
      orderBy: { createdAt: "asc" },
      include: { author: true },
    });
    res.json({
      task: serializeTask(task as TaskWithRels),
      comments: comments.map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.createdAt,
        author: { id: c.author.id, name: c.author.name, avatarColor: c.author.avatarColor },
      })),
    });
  })
);

// Update a task (used for edits and board drag-and-drop).
tasksRouter.patch(
  "/tasks/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const existing = await loadTaskForUser(req.userId!, req.params.id);
    const input = updateTaskSchema.parse(req.body);
    if (input.assigneeId) await assertAssigneeInWorkspace(req.userId!, input.assigneeId);

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.order !== undefined ? { order: input.order } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.dueDate !== undefined
          ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
          : {}),
      },
      include: taskInclude,
    });

    if (input.status !== undefined && input.status !== existing.status) {
      await logActivity({
        projectId: task.projectId,
        userId: req.userId!,
        type: "TASK_MOVED",
        message: `moved "${task.title}" to ${input.status.replace("_", " ").toLowerCase()}`,
        taskId: task.id,
      });
    }
    res.json({ task: serializeTask(task) });
  })
);

tasksRouter.delete(
  "/tasks/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    await loadTaskForUser(req.userId!, req.params.id);
    await prisma.task.delete({ where: { id: req.params.id } });
    res.status(204).end();
  })
);

// Comments.
tasksRouter.post(
  "/tasks/:id/comments",
  asyncHandler(async (req: AuthedRequest, res) => {
    const task = await loadTaskForUser(req.userId!, req.params.id);
    const { body } = createCommentSchema.parse(req.body);
    const comment = await prisma.comment.create({
      data: { taskId: req.params.id, authorId: req.userId!, body },
      include: { author: true },
    });
    await logActivity({
      projectId: task.projectId,
      userId: req.userId!,
      type: "COMMENT_ADDED",
      message: `commented on "${task.title}"`,
      taskId: task.id,
    });
    res.status(201).json({
      comment: {
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt,
        author: {
          id: comment.author.id,
          name: comment.author.name,
          avatarColor: comment.author.avatarColor,
        },
      },
    });
  })
);

tasksRouter.use((err: unknown, _req: AuthedRequest, res: import("express").Response, next: import("express").NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  next(err);
});
