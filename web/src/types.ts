export type TaskStatus = "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type ProjectStatus = "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  role?: string;
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  color: string;
  status: ProjectStatus;
  createdAt: string;
  taskCount?: number;
  doneCount?: number;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  order: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
  assignee: User | null;
  createdBy: User;
}

export interface Comment {
  id: string;
  body: string;
  createdAt: string;
  author: User;
}

export interface Activity {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  taskId: string | null;
  user: User;
}

export interface DashboardData {
  totals: { projects: number; tasks: number; done: number; overdue: number };
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  myTasks: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
    projectId: string;
    projectName: string;
    projectColor: string;
  }>;
}

export const TASK_STATUSES: TaskStatus[] = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
export const TASK_PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};
