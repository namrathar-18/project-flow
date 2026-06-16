import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Avatar } from "./Avatar";

function Logo() {
  return (
    <div className="flex items-center gap-2 px-2">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <rect x="3" y="4" width="4" height="16" rx="1.5" />
          <rect x="10" y="4" width="4" height="10" rx="1.5" opacity="0.8" />
          <rect x="17" y="4" width="4" height="13" rx="1.5" opacity="0.6" />
        </svg>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-ink-900">ProjectFlow</span>
    </div>
  );
}

const navItems = [
  {
    to: "/",
    label: "Dashboard",
    icon: "M3 12l9-9 9 9M5 10v10h14V10",
  },
  {
    to: "/projects",
    label: "Projects",
    icon: "M3 7h18M3 7l2-3h14l2 3M3 7v13h18V7",
  },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="flex w-60 shrink-0 flex-col border-r border-ink-200 bg-white">
        <div className="flex h-14 items-center border-b border-ink-100">
          <Logo />
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive ? "bg-indigo-50 text-indigo-700" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                }`
              }
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {item.label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <div className="border-t border-ink-100 p-3">
            <div className="flex items-center gap-2.5">
              <Avatar name={user.name} color={user.avatarColor} size={34} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-ink-800">{user.name}</div>
                <div className="truncate text-xs text-ink-400">{user.email}</div>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="mt-2 w-full rounded-lg px-3 py-1.5 text-left text-xs font-semibold text-ink-500 hover:bg-ink-50 hover:text-rose-600"
            >
              Sign out
            </button>
          </div>
        )}
      </aside>
      <main className="flex-1 overflow-y-auto bg-ink-100">
        <Outlet />
      </main>
    </div>
  );
}
