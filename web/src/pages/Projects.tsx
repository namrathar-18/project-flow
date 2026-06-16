import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { Project } from "../types";
import { PageHeader } from "../components/PageHeader";
import { CreateProjectModal } from "../components/CreateProjectModal";

function ProgressRing({ done, total, color }: { done: number; total: number; color: string }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="shrink-0 text-xs font-semibold text-ink-500">{pct}%</span>
    </div>
  );
}

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    api
      .listProjects()
      .then((res) => setProjects(res.projects))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} project${projects.length === 1 ? "" : "s"} in your workspace`}
        actions={
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New project
          </button>
        }
      />
      <div className="p-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-40 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <p className="text-lg font-semibold text-ink-700">No projects yet</p>
            <p className="mt-1 text-sm text-ink-400">Create your first project to start tracking work.</p>
            <button className="btn-primary mt-4" onClick={() => setModalOpen(true)}>
              New project
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="card group p-5 transition hover:shadow-md">
                <div className="flex items-start justify-between">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.key.slice(0, 2)}
                  </span>
                  <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-500">
                    {p.key}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-ink-900 group-hover:text-indigo-700">{p.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-ink-500">
                  {p.description || "No description"}
                </p>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-ink-400">
                    <span>{p.doneCount ?? 0} of {p.taskCount ?? 0} done</span>
                  </div>
                  <ProgressRing done={p.doneCount ?? 0} total={p.taskCount ?? 0} color={p.color} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <CreateProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(project) => setProjects((prev) => [{ ...project, taskCount: 0, doneCount: 0 }, ...prev])}
      />
    </div>
  );
}
