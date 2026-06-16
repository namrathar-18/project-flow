import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Task, TaskStatus } from "../types";
import { STATUS_LABELS } from "../types";
import { TaskCard } from "./TaskCard";

const COLUMN_ACCENT: Record<TaskStatus, string> = {
  BACKLOG: "bg-ink-400",
  TODO: "bg-slate-500",
  IN_PROGRESS: "bg-indigo-500",
  IN_REVIEW: "bg-purple-500",
  DONE: "bg-emerald-500",
};

export function KanbanColumn({
  status,
  tasks,
  onOpen,
  onAdd,
}: {
  status: TaskStatus;
  tasks: Task[];
  onOpen: (id: string) => void;
  onAdd: (status: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { type: "column", status } });

  return (
    <div className="flex w-72 shrink-0 flex-col">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${COLUMN_ACCENT[status]}`} />
          <span className="text-sm font-bold text-ink-700">{STATUS_LABELS[status]}</span>
          <span className="rounded-full bg-ink-200 px-1.5 text-xs font-semibold text-ink-500">{tasks.length}</span>
        </div>
        <button
          onClick={() => onAdd(status)}
          className="rounded p-1 text-ink-400 hover:bg-ink-200 hover:text-ink-700"
          aria-label={`Add task to ${STATUS_LABELS[status]}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
      <div
        ref={setNodeRef}
        className={`flex flex-1 flex-col gap-2 rounded-xl p-2 transition ${
          isOver ? "bg-indigo-100/70 ring-2 ring-inset ring-indigo-200" : "bg-ink-200/40"
        }`}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((t) => (
            <TaskCard key={t.id} task={t} onOpen={onOpen} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <button
            onClick={() => onAdd(status)}
            className="rounded-lg border border-dashed border-ink-300 py-6 text-xs font-medium text-ink-400 hover:border-indigo-300 hover:text-indigo-500"
          >
            + Add task
          </button>
        )}
      </div>
    </div>
  );
}
