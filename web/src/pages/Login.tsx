import { useState, type FormEvent } from "react";
import { useAuth } from "../auth";
import { ApiError } from "../api";

export function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("demo@projectflow.app");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setError("");
    if (next === "register") {
      setEmail("");
      setPassword("");
    } else {
      setEmail("demo@projectflow.app");
      setPassword("password123");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-600 via-indigo-500 to-purple-600 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-white">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <rect x="3" y="4" width="4" height="16" rx="1.5" />
              <rect x="10" y="4" width="4" height="10" rx="1.5" opacity="0.8" />
              <rect x="17" y="4" width="4" height="13" rx="1.5" opacity="0.6" />
            </svg>
          </span>
          <span className="text-2xl font-extrabold tracking-tight">ProjectFlow</span>
        </div>

        <div className="card p-6">
          <h1 className="text-xl font-bold text-ink-900">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {mode === "login"
              ? "Sign in to manage your projects and tasks."
              : "Get started with your own workspace in seconds."}
          </p>

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input
                  id="name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  required
                />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"
                required
                minLength={6}
              />
            </div>

            {error && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{error}</div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? "Please wait\u2026" : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-ink-500">
            {mode === "login" ? (
              <>
                New to ProjectFlow?{" "}
                <button className="font-semibold text-indigo-600 hover:underline" onClick={() => switchMode("register")}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button className="font-semibold text-indigo-600 hover:underline" onClick={() => switchMode("login")}>
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>

        {mode === "login" && (
          <p className="mt-4 text-center text-xs text-white/80">
            Demo account: <span className="font-semibold">demo@projectflow.app</span> / <span className="font-semibold">password123</span>
          </p>
        )}
      </div>
    </div>
  );
}
