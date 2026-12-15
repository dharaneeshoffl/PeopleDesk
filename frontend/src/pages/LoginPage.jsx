import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Users,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    if (isRegister) {
      const result = await register(form);
      setBusy(false);
      if (result.ok) {
        setIsRegister(false);
        setError("Account created. Please sign in.");
      } else setError(result.message);
      return;
    }
    const result = await login(form);
    setBusy(false);
    if (result.ok) navigate("/");
    else setError(result.message);
  };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-28 -top-24 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <img
            src="/peopledesk.png"
            alt="PeopleDesk Logo"
            width={60}
            height={60}
          />
          <span className="text-xl font-bold">PeopleDesk</span>
        </div>
        <div className="relative max-w-xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-teal-200">
            <Zap size={14} /> PEOPLE OPERATIONS, SIMPLIFIED
          </p>
          <h1 className="text-5xl font-bold leading-[1.12] tracking-tight xl:text-6xl">
            Your people.
            <br />
            <span className="text-teal-300">One clear view.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
            Bring employee records, attendance, departments, and leave workflows
            together in one thoughtful workspace.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              ["01", "Employee data"],
              ["02", "Team insights"],
              ["03", "Simple workflows"],
            ].map(([n, label]) => (
              <div
                key={n}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                <p className="text-xs font-bold text-teal-300">{n}</p>
                <p className="mt-2 text-xs font-medium text-slate-200">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={16} /> Designed for your team's daily work.
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-700 text-white">
              <Activity size={23} />
            </div>
            <span className="text-xl font-bold text-slate-950">PeopleDesk</span>
          </div>
          <div className="mb-8">
            <p className="text-sm font-semibold text-teal-700">
              WELCOME {isRegister ? "ABOARD" : "BACK"}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              {isRegister ? "Create your account" : "Sign in to your workspace"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isRegister
                ? "Set up your PeopleDesk administrator account."
                : "Enter your details to access your people dashboard."}
            </p>
          </div>
          <form onSubmit={submit} className="space-y-5">
            {isRegister && (
              <div>
                <label className="label" htmlFor="name">
                  Full name
                </label>
                <div className="relative">
                  <Users
                    size={17}
                    className="absolute left-3.5 top-3.5 text-slate-400"
                  />
                  <input
                    className="input pl-10"
                    id="name"
                    name="name"
                    value={form.name}
                    onChange={change}
                    placeholder="Your full name"
                    required
                  />
                </div>
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-3.5 text-slate-400"
                />
                <input
                  className="input pl-10"
                  id="email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={change}
                  placeholder="you@company.com"
                  required
                />
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="label mb-0" htmlFor="password">
                  Password
                </label>
                <span className="text-xs font-semibold text-teal-700">
                  Secure access
                </span>
              </div>
              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="absolute left-3.5 top-3.5 text-slate-400"
                />
                <input
                  className="input pl-10 pr-11"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={change}
                  placeholder="Enter your password"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            {error && (
              <p
                className={`rounded-xl px-3 py-2 text-sm ${error.startsWith("Account created") ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
              >
                {error}
              </p>
            )}
            <button disabled={busy} className="btn-primary w-full py-3">
              {busy
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account?" : "New to PeopleDesk?"}{" "}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="font-semibold text-teal-700 hover:text-teal-900"
            >
              {isRegister ? "Sign in" : "Create account"}
            </button>
          </p>
          <p className="mt-10 text-center text-xs leading-5 text-slate-400">
            By continuing, you agree to your organization's access and data
            policies.
          </p>
        </div>
      </section>
    </div>
  );
}
