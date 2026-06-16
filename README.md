# ProjectFlow

> Intelligent Work Management Platform — MVP

ProjectFlow is a lightweight project & work management app: plan projects, track
tasks on a Kanban board, collaborate with comments, and see workspace health at a
glance. This repository contains the **MVP slice** of the broader
[product vision](docs/VISION.md): auth + workspaces, projects, tasks, a
drag-and-drop board, list view, comments/activity feed, and a dashboard.

## Tech stack

| Layer    | Tech                                                       |
| -------- | ---------------------------------------------------------- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, dnd-kit, React Router |
| Backend  | Node, Express, Prisma ORM, JWT auth, Zod validation        |
| Database | SQLite (zero-config local dev; swap `DATABASE_URL` for Postgres) |
| Tests    | Vitest + Supertest (API integration tests)                |

Monorepo via npm workspaces:

```
projectflow/
├── server/   # Express + Prisma API
└── web/      # React + Vite SPA
```

## Quick start

Requires Node 20+.

```bash
# 1. install all workspace deps
npm install

# 2. create the server env file and set up the database (generate + migrate + seed)
cp server/.env.example server/.env
npm run db:setup --workspace server

# 3. run both API (:4000) and web (:5173) together
npm run dev
```

Then open http://localhost:5173 and sign in with the seeded demo account:

```
demo@projectflow.app / password123
```

The Vite dev server proxies `/api` to the backend, so no extra config is needed.

## Useful scripts

Run from the repo root:

| Command             | Description                                  |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Run API + web concurrently                   |
| `npm run build`     | Type-check and build both packages           |
| `npm run lint`      | ESLint over server + web                      |
| `npm run typecheck` | TypeScript checks over server + web           |
| `npm test`          | Run the API integration test suite           |

Database helpers (run with `--workspace server`): `db:setup`, `db:push`,
`db:seed`, `db:generate`.

## Features in this MVP

- **Auth** — register/login with JWT; each new user gets their own workspace.
- **Projects** — create projects with color + auto-derived key; progress tracking.
- **Tasks** — title, description, status, priority, assignee, due date.
- **Kanban board** — 5 columns with drag-and-drop across statuses (dnd-kit).
- **List view** — sortable table of all tasks in a project.
- **Task detail** — inline edit, comments, activity logging.
- **Dashboard** — workspace totals, tasks-by-status chart, "my open tasks".
- **Activity feed** — per-project audit of task creation, moves, and comments.

## API overview

All routes are under `/api`. Authenticated routes require an
`Authorization: Bearer <token>` header.

| Method | Path                              | Description              |
| ------ | --------------------------------- | ------------------------ |
| POST   | `/auth/register`                  | Create account + workspace |
| POST   | `/auth/login`                     | Log in                   |
| GET    | `/auth/me`                        | Current user             |
| GET    | `/projects`                       | List projects            |
| POST   | `/projects`                       | Create project           |
| GET    | `/projects/:id/tasks`             | List tasks in project    |
| POST   | `/projects/:id/tasks`             | Create task              |
| PATCH  | `/tasks/:id`                      | Update task (move/edit)  |
| POST   | `/tasks/:id/comments`             | Add comment              |
| GET    | `/dashboard`                      | Workspace dashboard data |

## Roadmap

The full product vision (PPM, Gantt/scheduling, resource management, workflow
automation, AI assistant, reporting, GRC, integrations) is captured in
[docs/VISION.md](docs/VISION.md). This MVP intentionally ships the core work-
execution loop first; later modules build on these primitives.
