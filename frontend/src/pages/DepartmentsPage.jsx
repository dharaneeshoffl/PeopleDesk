import { useEffect, useState } from "react";
import { Building2, Plus, Users } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import EmptyState from "../components/common/EmptyState";
import { departmentService, employeeService } from "../services/peopleService";
import { getId } from "../utils/format";

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", manager: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const results = await Promise.allSettled([departmentService.list(), employeeService.list()]);
    if (results[0].status === "fulfilled") setDepartments(results[0].value);
    if (results[1].status === "fulfilled") setEmployees(results[1].value);
  };
  useEffect(() => { load(); }, []);
  const countFor = (department) => employees.filter((e) => (e.department || e.departmentName || "").toLowerCase() === (department.name || department.departmentName || "").toLowerCase()).length;
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { await departmentService.create(form); setOpen(false); setForm({ name: "", description: "", manager: "" }); setNotice("Department created successfully."); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not create department. Check your API field names."); }
    finally { setBusy(false); }
  };
  return <>
    <PageHeader title="Departments" subtitle="Create and organize the teams that make up your organization." action={<button className="btn-primary" onClick={() => { setError(""); setOpen(true); }}><Plus size={17} /> Add department</button>} />
    {notice && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
    <div className="mb-5 grid gap-4 sm:grid-cols-3"><div className="card p-5"><p className="text-sm text-slate-500">Total departments</p><p className="mt-2 text-3xl font-bold text-slate-950">{departments.length}</p></div><div className="card p-5"><p className="text-sm text-slate-500">Employees assigned</p><p className="mt-2 text-3xl font-bold text-slate-950">{employees.filter((e) => e.department || e.departmentName).length}</p></div><div className="card p-5"><p className="text-sm text-slate-500">Unassigned employees</p><p className="mt-2 text-3xl font-bold text-slate-950">{employees.filter((e) => !e.department && !e.departmentName).length}</p></div></div>
    {departments.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{departments.map((department, index) => <article key={getId(department) || department.name || index} className="card p-5 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between"><div className={`rounded-2xl p-3 ${["bg-teal-50 text-teal-700", "bg-violet-50 text-violet-700", "bg-blue-50 text-blue-700", "bg-amber-50 text-amber-700"][index % 4]}`}><Building2 size={22} /></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Department {String(index + 1).padStart(2, "0")}</span></div><h3 className="mt-5 text-lg font-bold text-slate-900">{department.name || department.departmentName || "Unnamed department"}</h3><p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{department.description || "No department description has been added."}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Users size={16} /> Team members</div><span className="text-lg font-bold text-slate-900">{countFor(department)}</span></div>{department.manager && <p className="mt-3 text-xs text-slate-500">Manager: <span className="font-semibold text-slate-700">{department.manager}</span></p>}</article>)}</div> : <div className="card"><EmptyState title="No departments yet" description="Create your first department to organize employee records." /></div>}
    <Modal open={open} onClose={() => setOpen(false)} title="Create department" description="Set up a new team in your organization."><form onSubmit={submit} className="space-y-4"><Field label="Department name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /><Field label="Description" name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this team do?" /><Field label="Department manager" name="manager" value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} />{error && <p className="text-sm text-rose-600">{error}</p>}<div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button disabled={busy} className="btn-primary">{busy ? "Creating..." : "Create department"}</button></div></form></Modal>
  </>;
}
