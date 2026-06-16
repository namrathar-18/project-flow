import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

async function main() {
  console.log("Seeding ProjectFlow demo data...");

  // Reset (order matters due to FKs).
  await prisma.activity.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  const workspace = await prisma.workspace.create({ data: { name: "Acme Corp" } });

  const people = [
    { name: "Demo User", email: "demo@projectflow.app", avatarColor: "#6366f1", role: "OWNER" },
    { name: "Priya Sharma", email: "priya@projectflow.app", avatarColor: "#ec4899", role: "ADMIN" },
    { name: "Marcus Lee", email: "marcus@projectflow.app", avatarColor: "#10b981", role: "MEMBER" },
    { name: "Elena Rossi", email: "elena@projectflow.app", avatarColor: "#f59e0b", role: "MEMBER" },
  ];

  const users = [];
  for (const p of people) {
    const user = await prisma.user.create({
      data: {
        name: p.name,
        email: p.email,
        passwordHash,
        avatarColor: p.avatarColor,
        memberships: { create: { workspaceId: workspace.id, role: p.role } },
      },
    });
    users.push(user);
  }
  const [demo, priya, marcus, elena] = users;

  const projectsData = [
    {
      name: "Website Redesign",
      key: "WEB",
      color: "#6366f1",
      description: "Rebuild the marketing site with a modern design system and CMS.",
      tasks: [
        { title: "Audit current site analytics", status: "DONE", priority: "MEDIUM", assignee: priya, due: -5 },
        { title: "Define new information architecture", status: "DONE", priority: "HIGH", assignee: demo, due: -2 },
        { title: "Design homepage hero", status: "IN_REVIEW", priority: "HIGH", assignee: elena, due: 1 },
        { title: "Build component library in Figma", status: "IN_PROGRESS", priority: "MEDIUM", assignee: elena, due: 3 },
        { title: "Implement responsive nav", status: "IN_PROGRESS", priority: "HIGH", assignee: marcus, due: 2 },
        { title: "Set up headless CMS", status: "TODO", priority: "MEDIUM", assignee: marcus, due: 6 },
        { title: "Migrate blog content", status: "TODO", priority: "LOW", assignee: priya, due: 9 },
        { title: "SEO & metadata pass", status: "BACKLOG", priority: "LOW", assignee: null, due: null },
        { title: "Accessibility audit (WCAG AA)", status: "BACKLOG", priority: "MEDIUM", assignee: null, due: null },
      ],
    },
    {
      name: "Mobile App Launch",
      key: "MOB",
      color: "#10b981",
      description: "Ship v1 of the iOS and Android apps to the stores.",
      tasks: [
        { title: "Finalize onboarding flow", status: "DONE", priority: "HIGH", assignee: demo, due: -3 },
        { title: "Integrate push notifications", status: "IN_PROGRESS", priority: "HIGH", assignee: marcus, due: 1 },
        { title: "Offline mode caching", status: "IN_PROGRESS", priority: "URGENT", assignee: marcus, due: -1 },
        { title: "App Store screenshots & copy", status: "TODO", priority: "MEDIUM", assignee: elena, due: 4 },
        { title: "Beta test with 50 users", status: "TODO", priority: "HIGH", assignee: priya, due: 7 },
        { title: "Crash reporting setup", status: "BACKLOG", priority: "MEDIUM", assignee: null, due: null },
      ],
    },
    {
      name: "Q3 Marketing Campaign",
      key: "MKT",
      color: "#f59e0b",
      description: "Cross-channel campaign for the Q3 product launch.",
      tasks: [
        { title: "Campaign messaging brief", status: "DONE", priority: "HIGH", assignee: priya, due: -4 },
        { title: "Email drip sequence", status: "IN_REVIEW", priority: "MEDIUM", assignee: priya, due: 2 },
        { title: "Paid social creative", status: "TODO", priority: "MEDIUM", assignee: elena, due: 5 },
        { title: "Landing page A/B test", status: "TODO", priority: "LOW", assignee: marcus, due: 8 },
        { title: "Influencer outreach list", status: "BACKLOG", priority: "LOW", assignee: null, due: null },
      ],
    },
  ];

  for (const pd of projectsData) {
    const project = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        name: pd.name,
        key: pd.key,
        color: pd.color,
        description: pd.description,
      },
    });

    const orderByStatus: Record<string, number> = {};
    for (const t of pd.tasks) {
      orderByStatus[t.status] = (orderByStatus[t.status] ?? 0) + 1000;
      const task = await prisma.task.create({
        data: {
          projectId: project.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
          assigneeId: t.assignee?.id ?? null,
          createdById: demo.id,
          dueDate: t.due === null ? null : daysFromNow(t.due),
          order: orderByStatus[t.status],
          description: "",
        },
      });

      await prisma.activity.create({
        data: {
          projectId: project.id,
          taskId: task.id,
          userId: demo.id,
          type: "TASK_CREATED",
          message: `created task "${task.title}"`,
        },
      });
    }

    // A couple of sample comments on the first task of each project.
    const firstTask = await prisma.task.findFirst({ where: { projectId: project.id } });
    if (firstTask) {
      await prisma.comment.create({
        data: { taskId: firstTask.id, authorId: priya.id, body: "Kicking this off \u2014 will share an update by EOD." },
      });
      await prisma.comment.create({
        data: { taskId: firstTask.id, authorId: marcus.id, body: "Sounds good, ping me if you need a hand." },
      });
      await prisma.activity.create({
        data: {
          projectId: project.id,
          taskId: firstTask.id,
          userId: priya.id,
          type: "COMMENT_ADDED",
          message: `commented on "${firstTask.title}"`,
        },
      });
    }
  }

  console.log("Seed complete.");
  console.log("Login with: demo@projectflow.app / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
