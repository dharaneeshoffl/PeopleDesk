import { useEffect, useState } from "react";
import { CalendarCheck, Plus, Search } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import { attendanceService, employeeService } from "../services/peopleService";
import { formatDate, getId } from "../utils/format";

const today = new Date().toISOString().slice(0, 10);
export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: "", date: today, checkIn: "09:00", checkOut: "18:00", status: "Present" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const result = await Promise.allSettled([attendanceService.list(), employeeService.list()]);
    if (result[0].status === "fulfilled") setRecords(result[0].value);
    if (result[1].status === "fulfilled") setEmployees(result[1].value);
  };
  useEffect(() => { load(); }, []);
  const filtered = records.filter((r) => `${r.employeeName || r.name || ""} ${r.status || ""} ${r.date || ""}`.toLowerCase().includes(query.toLowerCase()));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const person = employees.find((e) => String(getId(e)) === String(form.employeeId));
    const payload = { ...form, employeeName: person?.name || person?.fullName || "", employeeId: form.employeeId };
    try { await attendanceService.create(payload); setOpen(false); setNotice("Attendance record added."); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not save attendance. Check backend fields."); }
    finally { setBusy(false); }
  };
  const count = (status) => records.filter((r) => String(r.status || "").toLowerCase() === status.toLowerCase()).length;
  return <>
    <PageHeader title="Attendance" subtitle="Track daily attendance and keep a clear record of check-in and check-out times." action={<button className="btn-primary" onClick={() => { setError(""); setOpen(true); }}><Plus size={17} /> Add record</button>} />
    {notice && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
    <div className="mb-5 grid gap-4 sm:grid-cols-3"><div className="card p-5"><p className="text-sm text-slate-500">Total records</p><p className="mt-2 text-3xl font-bold">{records.length}</p></div><div className="card p-5"><p className="text-sm text-slate-500">Present</p><p className="mt-2 text-3xl font-bold text-emerald-700">{count("Present")}</p></div><div className="card p-5"><p className="text-sm text-slate-500">Absent</p><p className="mt-2 text-3xl font-bold text-rose-700">{count("Absent")}</p></div></div>
    <div className="card overflow-hidden"><div className="border-b border-slate-100 p-4"><div className="relative max-w-sm"><Search size={17} className="absolute left-3.5 top-3.5 text-slate-400" /><input className="input pl-10" placeholder="Search attendance..." value={query} onChange={(e) => setQuery(e.target.value)} /></div></div>{filtered.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3.5">Employee</th><th className="px-4 py-3.5">Date</th><th className="px-4 py-3.5">Check in</th><th className="px-4 py-3.5">Check out</th><th className="px-5 py-3.5">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((r, i) => <tr key={getId(r) || i} className="hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold text-slate-800">{r.employeeName || r.name || r.employee?.name || "Employee"}</td><td className="px-4 py-4 text-slate-600">{formatDate(r.date)}</td><td className="px-4 py-4 text-slate-600">{r.checkIn || r.check_in || "—"}</td><td className="px-4 py-4 text-slate-600">{r.checkOut || r.check_out || "—"}</td><td className="px-5 py-4"><StatusBadge status={r.status || "Present"} /></td></tr>)}</tbody></table></div> : <EmptyState title="No attendance records" description="Add an attendance record to start tracking daily presence." />}</div>
    <Modal open={open} onClose={() => setOpen(false)} title="Add attendance record" description="Record an employee's attendance."><form onSubmit={submit} className="space-y-4"><Field label="Employee" name="employeeId" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} options={employees.map((e) => ({ value: String(getId(e)), label: e.name || e.fullName || e.email }))} required /><div className="grid gap-4 sm:grid-cols-2"><Field label="Date" name="date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /><Field label="Status" name="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={["Present", "Absent", "Late", "Half Day"]} required /><Field label="Check-in time" name="checkIn" type="time" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} /><Field label="Check-out time" name="checkOut" type="time" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} /></div>{error && <p className="text-sm text-rose-600">{error}</p>}<div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button disabled={busy || !employees.length} className="btn-primary">{busy ? "Saving..." : "Save record"}</button></div>{!employees.length && <p className="text-xs text-amber-700">Add employees first, then create attendance records.</p>}</form></Modal>
  </>;
}
