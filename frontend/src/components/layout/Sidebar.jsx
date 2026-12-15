import { NavLink } from "react-router-dom";
import {
  Activity,
  Building2,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { initials } from "../../utils/format";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/employees", label: "Employees", icon: Users },
  { to: "/departments", label: "Departments", icon: Building2 },
  { to: "/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/leaves", label: "Leave requests", icon: WalletCards },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  return (
    <>
      {open && (
        <button
          aria-label="Close menu overlay"
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col bg-slate-950 text-white transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <img
              src="/peopledesk.png"
              alt="PeopleDesk Logo"
              width={60}
              height={60}
            />
            <div>
              <p className="text-lg font-bold tracking-tight">PeopleDesk</p>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-400">
                PEOPLE OPERATIONS
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-bold tracking-[0.18em] text-slate-500">
            WORKSPACE
          </p>
          <nav className="space-y-1">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive ? "bg-teal-400 text-slate-950 shadow-lg shadow-teal-950/20" : "text-slate-300 hover:bg-white/5 hover:text-white"}`
                }
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-700 text-sm font-bold">
                {initials(user?.name || user?.email || "Admin")}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {user?.name || "Administrator"}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {user?.role || "People Admin"}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              className="mt-3 flex w-full items-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
          <p className="mt-4 text-center text-[10px] text-slate-600">
            PeopleDesk UI · v1.0
          </p>
        </div>
      </aside>
    </>
  );
}
