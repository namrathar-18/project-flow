import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "test.db");

process.env.DATABASE_URL = `file:${dbPath}`;
process.env.JWT_SECRET = "test-secret";

let app: import("express").Express;

beforeAll(async () => {
  if (existsSync(dbPath)) rmSync(dbPath);
  execSync("npx prisma db push --skip-generate --force-reset", {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, DATABASE_URL: `file:${dbPath}` },
    stdio: "ignore",
  });
  const mod = await import("../src/app.js");
  app = mod.createApp();
});

afterAll(() => {
  if (existsSync(dbPath)) rmSync(dbPath);
});

describe("ProjectFlow API", () => {
  let token = "";
  let projectId = "";
  let taskId = "";

  it("reports health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("registers a user and creates a workspace", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test User", email: "test@example.com", password: "password123" });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    token = res.body.token;
  });

  it("rejects duplicate registration", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test User", email: "test@example.com", password: "password123" });
    expect(res.status).toBe(409);
  });

  it("rejects unauthenticated project access", async () => {
    const res = await request(app).get("/api/projects");
    expect(res.status).toBe(401);
  });

  it("creates a project with a derived key", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Website Redesign" });
    expect(res.status).toBe(201);
    expect(res.body.project.key).toBe("WR");
    projectId = res.body.project.id;
  });

  it("creates and lists tasks", async () => {
    const create = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Design homepage", priority: "HIGH" });
    expect(create.status).toBe(201);
    taskId = create.body.task.id;

    const list = await request(app)
      .get(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.tasks).toHaveLength(1);
    expect(list.body.tasks[0].title).toBe("Design homepage");
  });

  it("moves a task and records activity", async () => {
    const res = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "IN_PROGRESS" });
    expect(res.status).toBe(200);
    expect(res.body.task.status).toBe("IN_PROGRESS");

    const activity = await request(app)
      .get(`/api/projects/${projectId}/activity`)
      .set("Authorization", `Bearer ${token}`);
    expect(activity.status).toBe(200);
    expect(activity.body.activities.some((a: { type: string }) => a.type === "TASK_MOVED")).toBe(true);
  });

  it("adds a comment to a task", async () => {
    const res = await request(app)
      .post(`/api/tasks/${taskId}/comments`)
      .set("Authorization", `Bearer ${token}`)
      .send({ body: "Looks good!" });
    expect(res.status).toBe(201);
    expect(res.body.comment.body).toBe("Looks good!");
  });

  it("returns dashboard stats", async () => {
    const res = await request(app).get("/api/dashboard").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.totals.projects).toBe(1);
    expect(res.body.totals.tasks).toBe(1);
    expect(res.body.byStatus.IN_PROGRESS).toBe(1);
  });

  it("validates task input", async () => {
    const res = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "" });
    expect(res.status).toBe(400);
  });
});
