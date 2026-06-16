import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "../types";
import { PriorityBadge } from "./Badges";
import { Avatar } from "./Avatar";
import { formatDate, isOverdue } from "../lib/format";

export function TaskCard({ task, onOpen }: { task: Task; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(task.id)}
      className="card cursor-grab space-y-2 p-3 active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold leading-snug text-ink-800">{task.title}</p>
      </div>
      <div className="flex items-center justify-between">
        <PriorityBadge priority={task.priority} />
        <div className="flex items-center gap-2 text-ink-400">
          {task.commentCount > 0 && (
            <span className="flex items-center gap-0.5 text-xs">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              {task.commentCount}
            </span>
          )}
          {task.dueDate && (
            <span className={`text-xs font-semibold ${isOverdue(task.dueDate, task.status) ? "text-rose-600" : "text-ink-400"}`}>
              {formatDate(task.dueDate)}
            </span>
          )}
          {task.assignee && <Avatar name={task.assignee.name} color={task.assignee.avatarColor} size={22} />}
        </div>
      </div>
    </div>
  );
}
