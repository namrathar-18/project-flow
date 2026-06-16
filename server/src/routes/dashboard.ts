import { Router } from "express";
import { prisma } from "../prisma.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { asyncHandler } from "../http.js";
import { getUserWorkspaceId } from "../workspace.js";
import { TASK_STATUSES, TASK_PRIORITIES } from "../validation.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const workspaceId = await getUserWorkspaceId(req.userId!);
    const projects = await prisma.project.findMany({ where: { workspaceId }, select: { id: true } });
    const projectIds = projects.map((p) => p.id);

    const tasks = await prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      include: { project: true, assignee: true },
    });

    const byStatus = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<string, number>;
    const byPriority = Object.fromEntries(TASK_PRIORITIES.map((p) => [p, 0])) as Record<string, number>;
    let overdue = 0;
    const now = new Date();

    for (const t of tasks) {
      byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
      if (t.dueDate && t.dueDate < now && t.status !== "DONE") overdue += 1;
    }

    const myTasks = tasks
      .filter((t) => t.assigneeId === req.userId && t.status !== "DONE")
      .sort((a, b) => {
        const ad = a.dueDate ? a.dueDate.getTime() : Infinity;
        const bd = b.dueDate ? b.dueDate.getTime() : Infinity;
        return ad - bd;
      })
      .slice(0, 8)
      .map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        projectId: t.projectId,
        projectName: t.project.name,
        projectColor: t.project.color,
      }));

    res.json({
      totals: {
        projects: projectIds.length,
        tasks: tasks.length,
        done: byStatus.DONE ?? 0,
        overdue,
      },
      byStatus,
      byPriority,
      myTasks,
    });
  })
);
