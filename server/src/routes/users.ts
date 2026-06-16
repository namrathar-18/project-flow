import { Router } from "express";
import { prisma } from "../prisma.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { asyncHandler } from "../http.js";
import { getUserWorkspaceId } from "../workspace.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

// List members of the current user's workspace (used for assignee pickers).
usersRouter.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const workspaceId = await getUserWorkspaceId(req.userId!);
    const memberships = await prisma.membership.findMany({
      where: { workspaceId },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    });
    res.json({
      users: memberships.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        avatarColor: m.user.avatarColor,
        role: m.role,
      })),
    });
  })
);
