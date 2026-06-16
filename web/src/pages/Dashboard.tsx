import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import type { DashboardData, TaskStatus } from "../types";
import { STATUS_LABELS, TASK_STATUSES } from "../types";
import { PageHeader } from "../components/PageHeader";
import { PriorityBadge } from "../components/Badges";
import { formatDate, isOverdue } from "../lib/format";

const STATUS_BAR_COLORS: Record<TaskStatus, string> = {
  BACKLOG: "bg-ink-300",
  TODO: "bg-slate-400",
  IN_PROGRESS: "bg-indigo-500",
  IN_REVIEW: "bg-purple-500",
  DONE: "bg-emerald-500",
};

function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</div>
      <div className={`mt-1 text-3xl font-extrabold ${accent}`}>{value}</div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const maxStatus = data ? Math.max(1, ...TASK_STATUSES.map((s) => data.byStatus[s] ?? 0)) : 1;
  const firstName = user?.name.split(" ")[0] ?? "there";

  return (
    <div>
      <PageHeader title={`Welcome back, ${firstName}`} subtitle="Here's what's happening across your workspace." />
      <div className="p-6">
        {loading || !data ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card h-24 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Projects" value={data.totals.projects} accent="text-indigo-600" />
              <StatCard label="Total Tasks" value={data.totals.tasks} accent="text-ink-900" />
              <StatCard label="Completed" value={data.totals.done} accent="text-emerald-600" />
              <StatCard label="Overdue" value={data.totals.overdue} accent="text-rose-600" />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-5">
                <h2 className="text-sm font-bold text-ink-900">Tasks by status</h2>
                <div className="mt-4 space-y-3">
                  {TASK_STATUSES.map((s) => {
                    const count = data.byStatus[s] ?? 0;
                    return (
                      <div key={s} className="flex items-center gap-3">
                        <div className="w-24 shrink-0 text-xs font-semibold text-ink-500">{STATUS_LABELS[s]}</div>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                          <div
                            className={`h-full rounded-full ${STATUS_BAR_COLORS[s]}`}
                            style={{ width: `${(count / maxStatus) * 100}%` }}
                          />
                        </div>
                        <div className="w-6 text-right text-sm font-semibold text-ink-700">{count}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card p-5">
                <h2 className="text-sm font-bold text-ink-900">My open tasks</h2>
                <div className="mt-3 divide-y divide-ink-100">
                  {data.myTasks.length === 0 && (
                    <p className="py-6 text-center text-sm text-ink-400">You're all caught up.</p>
                  )}
                  {data.myTasks.map((t) => (
                    <Link
                      key={t.id}
                      to={`/projects/${t.projectId}`}
                      className="flex items-center gap-3 py-2.5 hover:opacity-80"
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: t.projectColor }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink-800">{t.title}</span>
                        <span className="block truncate text-xs text-ink-400">{t.projectName}</span>
                      </span>
                      <PriorityBadge priority={t.priority} />
                      {t.dueDate && (
                        <span
                          className={`shrink-0 text-xs font-semibold ${
                            isOverdue(t.dueDate, t.status) ? "text-rose-600" : "text-ink-400"
                          }`}
                        >
                          {formatDate(t.dueDate)}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
