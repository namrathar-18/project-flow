import { Router } from "express";
import { prisma } from "../prisma.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { asyncHandler, HttpError } from "../http.js";
import { createProjectSchema, updateProjectSchema } from "../validation.js";
import { assertProjectAccess, getUserWorkspaceId } from "../workspace.js";

export const projectsRouter = Router();

projectsRouter.use(requireAuth);

function deriveKey(name: string): string {
  const letters = name.replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/);
  const base = letters.map((w) => w[0]).join("").slice(0, 4).toUpperCase();
  return base.length >= 2 ? base : (name.replace(/[^A-Za-z0-9]/g, "").toUpperCase() + "PRJ").slice(0, 3);
}

async function uniqueKey(workspaceId: string, desired: string): Promise<string> {
  let candidate = desired;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await prisma.project.findFirst({ where: { workspaceId, key: candidate } })) {
    n += 1;
    candidate = `${desired}${n}`;
  }
  return candidate;
}

projectsRouter.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const workspaceId = await getUserWorkspaceId(req.userId!);
    const projects = await prisma.project.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { tasks: true } } },
    });

    const withProgress = await Promise.all(
      projects.map(async (p) => {
        const done = await prisma.task.count({ where: { projectId: p.id, status: "DONE" } });
        return {
          id: p.id,
          name: p.name,
          key: p.key,
          description: p.description,
          color: p.color,
          status: p.status,
          createdAt: p.createdAt,
          taskCount: p._count.tasks,
          doneCount: done,
        };
      })
    );
    res.json({ projects: withProgress });
  })
);

projectsRouter.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const workspaceId = await getUserWorkspaceId(req.userId!);
    const input = createProjectSchema.parse(req.body);
    const desired = (input.key ?? deriveKey(input.name)).toUpperCase();
    const key = await uniqueKey(workspaceId, desired);

    const project = await prisma.project.create({
      data: {
        workspaceId,
        name: input.name,
        key,
        description: input.description ?? "",
        color: input.color ?? "#6366f1",
      },
    });
    res.status(201).json({ project });
  })
);

projectsRouter.get(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertProjectAccess(req.userId!, req.params.id);
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    res.json({ project });
  })
);

projectsRouter.patch(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertProjectAccess(req.userId!, req.params.id);
    const input = updateProjectSchema.parse(req.body);
    const project = await prisma.project.update({ where: { id: req.params.id }, data: input });
    res.json({ project });
  })
);

projectsRouter.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertProjectAccess(req.userId!, req.params.id);
    await prisma.project.delete({ where: { id: req.params.id } });
    res.status(204).end();
  })
);

// Activity feed for a project.
projectsRouter.get(
  "/:id/activity",
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertProjectAccess(req.userId!, req.params.id);
    const activities = await prisma.activity.findMany({
      where: { projectId: req.params.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { user: true },
    });
    res.json({
      activities: activities.map((a) => ({
        id: a.id,
        type: a.type,
        message: a.message,
        createdAt: a.createdAt,
        taskId: a.taskId,
        user: { id: a.user.id, name: a.user.name, avatarColor: a.user.avatarColor },
      })),
    });
  })
);

// Guard against missing-project errors surfacing as 500s.
projectsRouter.use((err: unknown, _req: AuthedRequest, res: import("express").Response, next: import("express").NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  next(err);
});
