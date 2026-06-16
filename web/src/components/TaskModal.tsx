import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import type { Comment, Task, TaskPriority, TaskStatus, User } from "../types";
import { PRIORITY_LABELS, STATUS_LABELS, TASK_PRIORITIES, TASK_STATUSES } from "../types";
import { Modal } from "./Modal";
import { Avatar } from "./Avatar";
import { formatDateTime, relativeTime, toDateInputValue } from "../lib/format";

export function TaskModal({
  taskId,
  members,
  onClose,
  onChanged,
  onDeleted,
}: {
  taskId: string;
  members: User[];
  onClose: () => void;
  onChanged: (task: Task) => void;
  onDeleted: (taskId: string) => void;
}) {
  const { user } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newComment, setNewComment] = useState("");
  const [savingComment, setSavingComment] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getTask(taskId).then((res) => {
      setTask(res.task);
      setComments(res.comments);
      setTitle(res.task.title);
      setDescription(res.task.description);
      setLoading(false);
    });
  }, [taskId]);

  const patch = async (body: Parameters<typeof api.updateTask>[1]) => {
    const { task: updated } = await api.updateTask(taskId, body);
    setTask(updated);
    onChanged(updated);
  };

  const saveTitle = () => {
    if (task && title.trim() && title !== task.title) patch({ title: title.trim() });
  };
  const saveDescription = () => {
    if (task && description !== task.description) patch({ description });
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;
    setSavingComment(true);
    try {
      const { comment } = await api.addComment(taskId, newComment.trim());
      setComments((prev) => [...prev, comment]);
      setNewComment("");
      if (task) {
        const updated = { ...task, commentCount: task.commentCount + 1 };
        setTask(updated);
        onChanged(updated);
      }
    } finally {
      setSavingComment(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    await api.deleteTask(taskId);
    onDeleted(taskId);
    onClose();
  };

  return (
    <Modal open onClose={onClose} width="max-w-3xl" title={task ? <span className="text-ink-400">Task details</span> : "Loading\u2026"}>
      {loading || !task ? (
        <div className="space-y-3">
          <div className="h-7 w-2/3 animate-pulse rounded bg-ink-100" />
          <div className="h-24 animate-pulse rounded bg-ink-100" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[1fr_220px]">
          <div className="space-y-5">
            <input
              className="w-full rounded-lg border border-transparent px-2 py-1 text-lg font-bold text-ink-900 hover:border-ink-200 focus:border-indigo-400 focus:outline-none"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
            />

            <div>
              <label className="label">Description</label>
              <textarea
                className="input min-h-[100px] resize-y"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={saveDescription}
                placeholder="Add a description\u2026"
              />
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold text-ink-900">
                Comments {comments.length > 0 && <span className="text-ink-400">({comments.length})</span>}
              </h3>
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-2.5">
                    <Avatar name={c.author.name} color={c.author.avatarColor} size={28} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-ink-800">{c.author.name}</span>
                        <span className="text-xs text-ink-400">{relativeTime(c.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-ink-600">{c.body}</p>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && <p className="text-sm text-ink-400">No comments yet.</p>}
              </div>

              <div className="mt-3 flex gap-2.5">
                {user && <Avatar name={user.name} color={user.avatarColor} size={28} />}
                <div className="flex-1">
                  <textarea
                    className="input min-h-[60px] resize-y"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment\u2026"
                  />
                  <div className="mt-2 flex justify-end">
                    <button className="btn-primary" onClick={submitComment} disabled={savingComment || !newComment.trim()}>
                      {savingComment ? "Posting\u2026" : "Comment"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={task.status}
                onChange={(e) => patch({ status: e.target.value as TaskStatus })}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select
                className="input"
                value={task.priority}
                onChange={(e) => patch({ priority: e.target.value as TaskPriority })}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Assignee</label>
              <select
                className="input"
                value={task.assignee?.id ?? ""}
                onChange={(e) => patch({ assigneeId: e.target.value || null })}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due date</label>
              <input
                type="date"
                className="input"
                value={toDateInputValue(task.dueDate)}
                onChange={(e) =>
                  patch({ dueDate: e.target.value ? new Date(e.target.value).toISOString() : null })
                }
              />
            </div>
            <div className="border-t border-ink-100 pt-3 text-xs text-ink-400">
              <div>Created by {task.createdBy.name}</div>
              <div>{formatDateTime(task.createdAt)}</div>
            </div>
            <button className="btn-danger w-full" onClick={remove}>
              Delete task
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
