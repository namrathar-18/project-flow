import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { api } from "../api";
import type { Activity, Project, Task, TaskStatus, User } from "../types";
import { TASK_STATUSES } from "../types";
import { PageHeader } from "../components/PageHeader";
import { KanbanColumn } from "../components/KanbanColumn";
import { TaskCard } from "../components/TaskCard";
import { CreateTaskModal } from "../components/CreateTaskModal";
import { TaskModal } from "../components/TaskModal";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { Avatar } from "../components/Avatar";
import { formatDate, isOverdue, relativeTime } from "../lib/format";

type Tab = "board" | "list" | "activity";

export function ProjectBoardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("board");
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [createStatus, setCreateStatus] = useState<TaskStatus | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    Promise.all([api.getProject(projectId), api.listTasks(projectId), api.listUsers()])
      .then(([p, t, u]) => {
        setProject(p.project);
        setTasks(t.tasks);
        setMembers(u.users);
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  const loadActivity = () => {
    if (projectId) api.projectActivity(projectId).then((res) => setActivities(res.activities));
  };

  useEffect(() => {
    if (tab === "activity") loadActivity();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, projectId]);

  const columns = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      BACKLOG: [], TODO: [], IN_PROGRESS: [], IN_REVIEW: [], DONE: [],
    };
    for (const t of tasks) map[t.status].push(t);
    for (const s of TASK_STATUSES) map[s].sort((a, b) => a.order - b.order);
    return map;
  }, [tasks]);

  const columnOf = (id: string): TaskStatus | null => {
    if ((TASK_STATUSES as string[]).includes(id)) return id as TaskStatus;
    return tasks.find((t) => t.id === id)?.status ?? null;
  };

  const onDragStart = (e: DragStartEvent) => {
    setActiveTask(tasks.find((t) => t.id === e.active.id) ?? null);
  };

  const onDragOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over) return;
    const activeCol = columnOf(active.id as string);
    const overCol = columnOf(over.id as string);
    if (!activeCol || !overCol || activeCol === overCol) return;
    setTasks((prev) =>
      prev.map((t) => (t.id === active.id ? { ...t, status: overCol } : t))
    );
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = e;
    if (!over) return;
    const targetCol = columnOf(over.id as string);
    if (!targetCol) return;

    setTasks((prev) => {
      const moved = prev.find((t) => t.id === active.id);
      if (!moved) return prev;

      const colTasks = prev.filter((t) => t.status === targetCol).sort((a, b) => a.order - b.order);
      const oldIndex = colTasks.findIndex((t) => t.id === active.id);
      let newIndex = colTasks.findIndex((t) => t.id === over.id);
      if (newIndex === -1) newIndex = colTasks.length - 1;

      const reordered = arrayMove(colTasks, oldIndex, newIndex);
      const pos = reordered.findIndex((t) => t.id === active.id);
      const before = reordered[pos - 1];
      const after = reordered[pos + 1];
      let newOrder: number;
      if (!before && !after) newOrder = 1000;
      else if (!before) newOrder = after.order / 2;
      else if (!after) newOrder = before.order + 1000;
      else newOrder = (before.order + after.order) / 2;

      api
        .updateTask(active.id as string, { status: targetCol, order: newOrder })
        .catch(() => loadTasks());

      return prev.map((t) => (t.id === active.id ? { ...t, status: targetCol, order: newOrder } : t));
    });
  };

  const loadTasks = () => {
    if (projectId) api.listTasks(projectId).then((res) => setTasks(res.tasks));
  };

  const upsertTask = (task: Task) =>
    setTasks((prev) => (prev.some((t) => t.id === task.id) ? prev.map((t) => (t.id === task.id ? task : t)) : [...prev, task]));

  const listTasks = [...tasks].sort((a, b) => {
    const order = TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status);
    return order !== 0 ? order : a.order - b.order;
  });

  if (loading) {
    return (
      <div>
        <PageHeader title="Loading\u2026" />
        <div className="flex gap-4 p-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 w-72 animate-pulse rounded-xl bg-ink-200/60" />
          ))}
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6">
        <p className="text-ink-500">Project not found.</p>
        <Link to="/projects" className="text-indigo-600 hover:underline">Back to projects</Link>
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "board", label: "Board" },
    { id: "list", label: "List" },
    { id: "activity", label: "Activity" },
  ];

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title={
          <span className="flex items-center gap-2.5">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: project.color }}
            >
              {project.key.slice(0, 2)}
            </span>
            {project.name}
          </span>
        }
        subtitle={
          <span className="flex items-center gap-2">
            <Link to="/projects" className="hover:underline">Projects</Link>
            <span>/</span>
            <span>{project.key}</span>
          </span>
        }
        actions={
          <button className="btn-primary" onClick={() => setCreateStatus("TODO")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New task
          </button>
        }
      />

      <div className="border-b border-ink-200 bg-white px-6">
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-ink-500 hover:text-ink-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "board" && (
        <div className="flex-1 overflow-x-auto p-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
          >
            <div className="flex h-full gap-4">
              {TASK_STATUSES.map((s) => (
                <KanbanColumn
                  key={s}
                  status={s}
                  tasks={columns[s]}
                  onOpen={setOpenTaskId}
                  onAdd={(status) => setCreateStatus(status)}
                />
              ))}
            </div>
            <DragOverlay>
              {activeTask ? <TaskCard task={activeTask} onOpen={() => {}} /> : null}
            </DragOverlay>
          </DndContext>
        </div>
      )}

      {tab === "list" && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-ink-100 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-2.5">Task</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Priority</th>
                  <th className="px-4 py-2.5">Assignee</th>
                  <th className="px-4 py-2.5">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {listTasks.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setOpenTaskId(t.id)}
                    className="cursor-pointer hover:bg-ink-50"
                  >
                    <td className="px-4 py-2.5 font-medium text-ink-800">{t.title}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-2.5"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-4 py-2.5">
                      {t.assignee ? (
                        <span className="flex items-center gap-2">
                          <Avatar name={t.assignee.name} color={t.assignee.avatarColor} size={22} />
                          <span className="text-ink-600">{t.assignee.name}</span>
                        </span>
                      ) : (
                        <span className="text-ink-400">Unassigned</span>
                      )}
                    </td>
                    <td className={`px-4 py-2.5 ${isOverdue(t.dueDate, t.status) ? "font-semibold text-rose-600" : "text-ink-500"}`}>
                      {t.dueDate ? formatDate(t.dueDate) : "\u2014"}
                    </td>
                  </tr>
                ))}
                {listTasks.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-ink-400">No tasks yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="card mx-auto max-w-2xl p-5">
            <h2 className="text-sm font-bold text-ink-900">Recent activity</h2>
            <div className="mt-4 space-y-4">
              {activities.map((a) => (
                <div key={a.id} className="flex gap-3">
                  <Avatar name={a.user.name} color={a.user.avatarColor} size={28} />
                  <div className="text-sm">
                    <span className="font-semibold text-ink-800">{a.user.name}</span>{" "}
                    <span className="text-ink-600">{a.message}</span>
                    <div className="text-xs text-ink-400">{relativeTime(a.createdAt)}</div>
                  </div>
                </div>
              ))}
              {activities.length === 0 && <p className="text-sm text-ink-400">No activity yet.</p>}
            </div>
          </div>
        </div>
      )}

      {createStatus && projectId && (
        <CreateTaskModal
          open
          projectId={projectId}
          members={members}
          defaultStatus={createStatus}
          onClose={() => setCreateStatus(null)}
          onCreated={(task) => upsertTask(task)}
        />
      )}

      {openTaskId && (
        <TaskModal
          taskId={openTaskId}
          members={members}
          onClose={() => setOpenTaskId(null)}
          onChanged={upsertTask}
          onDeleted={(id) => setTasks((prev) => prev.filter((t) => t.id !== id))}
        />
      )}
    </div>
  );
}
