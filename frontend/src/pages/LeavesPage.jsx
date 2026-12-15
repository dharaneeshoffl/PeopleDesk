import { useEffect, useState } from "react";
import { Check, Clock3, Plus, Search, X } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import { employeeService, leaveService } from "../services/peopleService";
import { formatDate, getId } from "../utils/format";

const blank = {
  employeeId: "",
  type: "Casual Leave",
  startDate: "",
  endDate: "",
  reason: "",
};
export default function LeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const result = await Promise.allSettled([
      leaveService.list(),
      employeeService.list(),
    ]);
    if (result[0].status === "fulfilled") setLeaves(result[0].value);
    if (result[1].status === "fulfilled") setEmployees(result[1].value);
  };
  useEffect(() => {
    load();
  }, []);
  const filtered = leaves.filter((l) =>
    `${l.employeeName || l.name || ""} ${l.type || l.leaveType || ""} ${l.status || ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const count = (status) =>
    leaves.filter(
      (l) =>
        String(l.status || "Pending").toLowerCase() === status.toLowerCase(),
    ).length;
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const employee = employees.find(
      (e) => String(getId(e)) === String(form.employeeId),
    );
    const payload = {
      ...form,
      employeeName: employee?.name || employee?.fullName || "",
      type: form.type,
    };
    try {
      await leaveService.create(payload);
      setOpen(false);
      setForm(blank);
      setNotice("Leave request submitted.");
      await load();
    } catch (e) {
      setError(
        e.response?.data?.message ||
          "Could not submit leave request. Check backend fields.",
      );
    } finally {
      setBusy(false);
    }
  };
  const updateStatus = async (leave, status) => {
    setError("");
    setNotice("");
    try {
      await leaveService.updateStatus(getId(leave), status);
      setNotice(`Leave request ${status.toLowerCase()}.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not update leave status.");
    }
  };
  return (
    <>
      <PageHeader
        title="Leave requests"
        subtitle="Review time-off requests and keep leave decisions organized."
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setError("");
              setOpen(true);
            }}
          >
            <Plus size={17} /> New request
          </button>
        }
      />
      {(notice || error) && (
        <div
          className={`mb-4 rounded-xl px-4 py-3 text-sm ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
        >
          {error || notice}
        </div>
      )}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-slate-500">All requests</p>
          <p className="mt-2 text-3xl font-bold">{leaves.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Pending review</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {count("Pending")}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Approved</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {count("Approved")}
          </p>
        </div>
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-sm">
            <Search
              size={17}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />
            <input
              className="input pl-10"
              placeholder="Search leave requests..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        {filtered.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">Leave type</th>
                  <th className="px-4 py-3.5">Duration</th>
                  <th className="px-4 py-3.5">Reason</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l, i) => (
                  <tr key={getId(l) || i} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {l.employeeName ||
                        l.name ||
                        l.employee?.name ||
                        "Employee"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {l.type || l.leaveType || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {formatDate(l.startDate || l.start_date)} –{" "}
                      {formatDate(l.endDate || l.end_date)}
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-4 text-slate-500">
                      {l.reason || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={l.status || "Pending"} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        {String(l.status || "Pending").toLowerCase() ===
                          "pending" && (
                          <>
                            <button
                              title="Approve"
                              onClick={() => updateStatus(l, "Approved")}
                              className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                            >
                              <Check size={17} />
                            </button>
                            <button
                              title="Reject"
                              onClick={() => updateStatus(l, "Rejected")}
                              className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                            >
                              <X size={17} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No leave requests"
            description="Leave requests submitted by your team will appear here."
          />
        )}
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New leave request"
        description="Submit a time-off request for an employee."
      >
        <form onSubmit={submit} className="space-y-4">
          <Field
            label="Employee"
            name="employeeId"
            value={form.employeeId}
            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            options={employees.map((e) => ({
              value: String(getId(e)),
              label: e.name || e.fullName || e.email,
            }))}
            required
          />
          <Field
            label="Leave type"
            name="type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            options={[
              "Casual Leave",
              "Sick Leave",
              "Annual Leave",
              "Unpaid Leave",
            ]}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Start date"
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
            <Field
              label="End date"
              name="endDate"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="reason">
              Reason
            </label>
            <textarea
              id="reason"
              className="input min-h-24 resize-y"
              name="reason"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Add a short reason..."
            />
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              disabled={busy || !employees.length}
              className="btn-primary"
            >
              {busy ? "Submitting..." : "Submit request"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
