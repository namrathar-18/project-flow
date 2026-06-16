import { prisma } from "./prisma.js";
import { HttpError } from "./http.js";

/**
 * Returns the first workspace the user is a member of. The MVP scopes every
 * user to a single workspace; this helper centralises that lookup so routes
 * can stay workspace-aware for a future multi-workspace expansion.
 */
export async function getUserWorkspaceId(userId: string): Promise<string> {
  const membership = await prisma.membership.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });
  if (!membership) {
    throw new HttpError(403, "User is not a member of any workspace");
  }
  return membership.workspaceId;
}

export async function assertProjectAccess(userId: string, projectId: string): Promise<string> {
  const workspaceId = await getUserWorkspaceId(userId);
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId } });
  if (!project) {
    throw new HttpError(404, "Project not found");
  }
  return workspaceId;
}
