import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Clock3,
  Users,
  WalletCards,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import StatCard from "../components/common/StatCard";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import {
  employeeService,
  departmentService,
  attendanceService,
  leaveService,
} from "../services/peopleService";
import { formatDate, getId } from "../utils/format";

export default function DashboardPage() {
  const [data, setData] = useState({
    employees: [],
    departments: [],
    attendance: [],
    leaves: [],
  });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      employeeService.list(),
      departmentService.list(),
      attendanceService.list(),
      leaveService.list(),
    ])
      .then((results) => {
        if (!alive) return;
        setData({
          employees: results[0].status === "fulfilled" ? results[0].value : [],
          departments:
            results[1].status === "fulfilled" ? results[1].value : [],
          attendance: results[2].status === "fulfilled" ? results[2].value : [],
          leaves: results[3].status === "fulfilled" ? results[3].value : [],
        });
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);
  const active = data.employees.filter(
    (item) => String(item.status || "active").toLowerCase() === "active",
  ).length;
  const pending = data.leaves.filter(
    (item) => String(item.status || "pending").toLowerCase() === "pending",
  ).length;
  const recent = [...data.employees].slice(-5).reverse();

  return (
    <>
      <PageHeader
        title="Good morning 👋"
        subtitle="Here's what's happening across your organization today."
        action={
          <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800">
            Workspace overview
          </span>
        }
      />
      <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total employees"
          value={loading ? "…" : data.employees.length}
          hint="People in your directory"
          icon={Users}
          tone="teal"
        />
        <StatCard
          label="Active employees"
          value={loading ? "…" : active}
          hint="Currently active records"
          icon={CalendarCheck}
          tone="blue"
        />
        <StatCard
          label="Departments"
          value={loading ? "…" : data.departments.length}
          hint="Teams across the company"
          icon={Building2}
          tone="violet"
        />
        <StatCard
          label="Pending leave"
          value={loading ? "…" : pending}
          hint="Requests awaiting review"
          icon={Clock3}
          tone="amber"
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="font-bold text-slate-900">
                Recently added employees
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Latest people in your directory
              </p>
            </div>
            <Link
              to="/employees"
              className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
            >
              View all <ArrowUpRight size={16} />
            </Link>
          </div>
          {recent.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Employee</th>
                    <th className="px-4 py-3 font-semibold">Department</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((employee) => (
                    <tr
                      key={getId(employee) || employee.email}
                      className="hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">
                          {employee.name ||
                            employee.fullName ||
                            "Unnamed employee"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {employee.email || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {employee.department ||
                          employee.departmentName ||
                          "Unassigned"}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={employee.status || "Active"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="Your directory is ready"
              description="Add your first employee to see your team activity here."
            />
          )}
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Quick actions</h2>
              <p className="mt-1 text-xs text-slate-500">
                Jump into common tasks
              </p>
            </div>
            <div className="rounded-xl bg-teal-50 p-2 text-teal-700">
              <WalletCards size={20} />
            </div>
          </div>
          <div className="space-y-3">
            {[
              {
                to: "/employees",
                title: "Manage employees",
                desc: "Add or update team profiles",
                icon: Users,
              },
              {
                to: "/departments",
                title: "Organize departments",
                desc: "Create teams and departments",
                icon: Building2,
              },
              {
                to: "/attendance",
                title: "Record attendance",
                desc: "Keep attendance up to date",
                icon: CalendarCheck,
              },
              {
                to: "/leaves",
                title: "Review leave requests",
                desc: `${pending} pending for approval`,
                icon: Clock3,
              },
            ].map(({ to, title, desc, icon: Icon }) => (
              <Link
                to={to}
                key={to}
                className="group flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5 transition hover:border-teal-200 hover:bg-teal-50/50"
              >
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 transition group-hover:bg-teal-100 group-hover:text-teal-800">
                  <Icon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{desc}</p>
                </div>
                <ArrowUpRight
                  size={16}
                  className="text-slate-300 group-hover:text-teal-700"
                />
              </Link>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-slate-950 p-4 text-white">
            <div className="flex items-center gap-2 text-teal-300">
              <CalendarCheck size={17} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Today
              </span>
            </div>
            <p className="mt-2 text-lg font-bold">
              {new Date().toLocaleDateString(undefined, { weekday: "long" })}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {formatDate(new Date())}
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
