import type {
  Activity,
  Comment,
  DashboardData,
  Project,
  Task,
  User,
} from "./types";

const TOKEN_KEY = "projectflow_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { ...(options.headers as Record<string, string>) };
  if (options.body) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, (data as { error?: string }).error ?? "Request failed");
  }
  return data as T;
}

export const api = {
  // Auth
  register: (body: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: () => request<{ user: User }>("/auth/me"),

  // Users
  listUsers: () => request<{ users: User[] }>("/users"),

  // Dashboard
  dashboard: () => request<DashboardData>("/dashboard"),

  // Projects
  listProjects: () => request<{ projects: Project[] }>("/projects"),
  getProject: (id: string) => request<{ project: Project }>(`/projects/${id}`),
  createProject: (body: { name: string; description?: string; color?: string }) =>
    request<{ project: Project }>("/projects", { method: "POST", body: JSON.stringify(body) }),
  updateProject: (id: string, body: Partial<Pick<Project, "name" | "description" | "color" | "status">>) =>
    request<{ project: Project }>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteProject: (id: string) => request<void>(`/projects/${id}`, { method: "DELETE" }),
  projectActivity: (id: string) => request<{ activities: Activity[] }>(`/projects/${id}/activity`),

  // Tasks
  listTasks: (projectId: string) =>
    request<{ tasks: Task[] }>(`/projects/${projectId}/tasks`),
  createTask: (
    projectId: string,
    body: {
      title: string;
      description?: string;
      status?: string;
      priority?: string;
      assigneeId?: string | null;
      dueDate?: string | null;
    }
  ) => request<{ task: Task }>(`/projects/${projectId}/tasks`, { method: "POST", body: JSON.stringify(body) }),
  getTask: (id: string) => request<{ task: Task; comments: Comment[] }>(`/tasks/${id}`),
  updateTask: (
    id: string,
    body: Partial<{
      title: string;
      description: string;
      status: string;
      priority: string;
      assigneeId: string | null;
      dueDate: string | null;
      order: number;
    }>
  ) => request<{ task: Task }>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteTask: (id: string) => request<void>(`/tasks/${id}`, { method: "DELETE" }),
  addComment: (taskId: string, body: string) =>
    request<{ comment: Comment }>(`/tasks/${taskId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
};
