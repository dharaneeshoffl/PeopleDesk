import { useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2, Users } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import { employeeService, departmentService } from "../services/peopleService";
import { getId, initials } from "../utils/format";

const blank = {
  name: "",
  email: "",
  role: "",
  department: "",
  status: "Active",
  phone: "",
};
export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const [people, teams] = await Promise.allSettled([
      employeeService.list(),
      departmentService.list(),
    ]);
    if (people.status === "fulfilled") setEmployees(people.value);
    if (teams.status === "fulfilled") setDepartments(teams.value);
  };
  useEffect(() => {
    load();
  }, []);
  const filtered = useMemo(
    () =>
      employees.filter((person) =>
        `${person.name || person.fullName || ""} ${person.email || ""} ${person.role || ""} ${person.department || person.departmentName || ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [employees, query],
  );

  const openCreate = () => {
    setEditing(null);
    setForm(blank);
    setError("");
    setNotice("");
    setModal(true);
  };
  const openEdit = (person) => {
    setEditing(person);
    setForm({
      ...blank,
      ...person,
      name: person.name || person.fullName || "",
      department: person.department || person.departmentName || "",
    });
    setError("");
    setNotice("");
    setModal(true);
  };
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editing) await employeeService.update(getId(editing), form);
      else await employeeService.create(form);
      setModal(false);
      setNotice(
        editing
          ? "Employee updated successfully."
          : "Employee added successfully.",
      );
      await load();
    } catch (e) {
      setError(
        e.response?.data?.message ||
          "Could not save employee. Check your backend API and field names.",
      );
    } finally {
      setBusy(false);
    }
  };
  const remove = async (person) => {
    if (
      !window.confirm(
        `Delete ${person.name || person.fullName || "this employee"}?`,
      )
    )
      return;
    try {
      await employeeService.remove(getId(person));
      setNotice("Employee deleted.");
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not delete employee.");
    }
  };
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Manage your employee directory, roles, and team details."
        action={
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={17} /> Add employee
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
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={17}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />
            <input
              className="input pl-10"
              placeholder="Search employees..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-800">
              {filtered.length}
            </span>{" "}
            employees
          </p>
        </div>
        {filtered.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Employee</th>
                  <th className="px-4 py-3.5 font-semibold">Role</th>
                  <th className="px-4 py-3.5 font-semibold">Department</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 font-semibold">Phone</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((person, index) => (
                  <tr
                    key={getId(person) || person.email || index}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${["bg-teal-100 text-teal-800", "bg-blue-100 text-blue-800", "bg-violet-100 text-violet-800", "bg-amber-100 text-amber-800"][index % 4]} text-xs font-bold`}
                        >
                          {initials(person.name || person.fullName)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {person.name || person.fullName || "Unnamed"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {person.email || "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {person.role || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {person.department || person.departmentName || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={person.status || "Active"} />
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {person.phone || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          title="Edit"
                          onClick={() => openEdit(person)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          title="Delete"
                          onClick={() => remove(person)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No employees found"
            description={
              query
                ? "Try another search term."
                : "Add your first employee to build your directory."
            }
          />
        )}
      </div>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? "Edit employee" : "Add employee"}
        description="Enter the employee details below."
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Full name"
              name="name"
              value={form.name}
              onChange={change}
              required
            />
            <Field
              label="Email address"
              name="email"
              value={form.email}
              onChange={change}
              type="email"
              required
            />
            <Field
              label="Role / job title"
              name="role"
              value={form.role}
              onChange={change}
              required
            />
            <Field
              label="Department"
              name="department"
              value={form.department}
              onChange={change}
              options={departments.map((d) => ({
                value: d.name || d.departmentName,
                label: d.name || d.departmentName,
              }))}
            />
            <Field
              label="Phone number"
              name="phone"
              value={form.phone}
              onChange={change}
            />
            <Field
              label="Status"
              name="status"
              value={form.status}
              onChange={change}
              options={["Active", "Inactive", "On Leave"]}
            />
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setModal(false)}
            >
              Cancel
            </button>
            <button disabled={busy} className="btn-primary" type="submit">
              {busy ? "Saving..." : editing ? "Save changes" : "Add employee"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
