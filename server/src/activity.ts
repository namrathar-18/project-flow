import { prisma } from "./prisma.js";

export async function logActivity(params: {
  projectId: string;
  userId: string;
  type: string;
  message: string;
  taskId?: string | null;
}): Promise<void> {
  await prisma.activity.create({
    data: {
      projectId: params.projectId,
      userId: params.userId,
      type: params.type,
      message: params.message,
      taskId: params.taskId ?? null,
    },
  });
}
