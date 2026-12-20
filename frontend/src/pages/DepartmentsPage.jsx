import { useEffect, useState, useMemo, useCallback } from "react";

import {
  Building2,
  Plus,
  Users,
  UserCheck,
  UserMinus,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UserRound,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Modal from "../components/common/Modal";
import Field from "../components/forms/Field";
import EmptyState from "../components/common/EmptyState";

import { departmentService, employeeService } from "../services/peopleService";

import { getId } from "../utils/format";

// ========================================
// INITIAL FORM
// ========================================

const initialForm = {
  name: "",
  description: "",
  manager: "",
};

// ========================================
// DEPARTMENT COLORS
// ========================================

const departmentColors = [
  "bg-teal-50 text-teal-700",
  "bg-violet-50 text-violet-700",
  "bg-blue-50 text-blue-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
  "bg-indigo-50 text-indigo-700",
];

// ========================================
// HELPER FUNCTIONS
// ========================================

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const getDepartmentName = (department) =>
  department.name ||
  department.departmentName ||
  department.department_name ||
  "";

const getEmployeeDepartment = (employee) =>
  employee.department?.name ||
  (typeof employee.department === "string" ? employee.department : "") ||
  employee.departmentName ||
  employee.department_name ||
  "";

const getManagerName = (department) =>
  department.manager?.name ||
  (typeof department.manager === "string" ? department.manager : "") ||
  department.managerName ||
  department.manager_name ||
  "";

// ========================================
// FIELD ERROR COMPONENT
// ========================================

function FieldError({ message }) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
    >
      <AlertCircle size={13} className="shrink-0" />
      {message}
    </p>
  );
}

// ========================================
// STAT CARD COMPONENT
// ========================================

function DepartmentStatCard({ label, value, icon: Icon, color, background }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{label}</p>

          <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${background}`}
        >
          <Icon size={21} className={color} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// DEPARTMENT LOADING SKELETON
// ========================================

function DepartmentSkeleton() {
  return (
    <div className="card animate-pulse p-5">
      <div className="flex items-center justify-between">
        <div className="h-12 w-12 rounded-2xl bg-slate-100" />

        <div className="h-6 w-24 rounded-full bg-slate-100" />
      </div>

      <div className="mt-5 h-5 w-40 rounded bg-slate-200" />

      <div className="mt-3 space-y-2">
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-3/4 rounded bg-slate-100" />
      </div>

      <div className="mt-5 flex justify-between border-t border-slate-100 pt-4">
        <div className="h-4 w-28 rounded bg-slate-100" />
        <div className="h-5 w-8 rounded bg-slate-200" />
      </div>
    </div>
  );
}

// ========================================
// DEPARTMENTS PAGE
// ========================================

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [query, setQuery] = useState("");

  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    ...initialForm,
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [failedServices, setFailedServices] = useState([]);

  // ========================================
  // LOAD DEPARTMENTS AND EMPLOYEES
  // ========================================

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setFailedServices([]);

    try {
      const results = await Promise.allSettled([
        departmentService.list(),
        employeeService.list(),
      ]);

      const failures = [];

      if (results[0].status === "fulfilled") {
        setDepartments(Array.isArray(results[0].value) ? results[0].value : []);
      } else {
        failures.push("departments");
      }

      if (results[1].status === "fulfilled") {
        setEmployees(Array.isArray(results[1].value) ? results[1].value : []);
      } else {
        failures.push("employees");
      }

      setFailedServices(failures);

      if (failures.length > 0) {
        setLoadError(
          `Unable to load ${failures.join(
            " and ",
          )}. Please check your backend connection.`,
        );
      }
    } catch {
      setFailedServices(["departments", "employees"]);

      setLoadError("Something went wrong while loading department data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ========================================
  // AUTO DISMISS SUCCESS MESSAGE
  // ========================================

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 5000);

    return () => clearTimeout(timer);
  }, [notice]);

  // ========================================
  // EMPLOYEE DEPARTMENT MATCHING
  // ========================================

  const belongsToDepartment = (employee, department) => {
    const employeeDepartmentId =
      employee.departmentId ??
      employee.department_id ??
      employee.department?.id ??
      employee.department?._id;

    const departmentId = getId(department);

    // Prefer department ID when available
    if (
      employeeDepartmentId != null &&
      employeeDepartmentId !== "" &&
      departmentId != null &&
      departmentId !== ""
    ) {
      return String(employeeDepartmentId) === String(departmentId);
    }

    // Otherwise match department name
    const employeeName = normalize(getEmployeeDepartment(employee));

    const departmentName = normalize(getDepartmentName(department));

    return (
      Boolean(employeeName && departmentName) && employeeName === departmentName
    );
  };

  // ========================================
  // DEPARTMENT EMPLOYEE COUNTS
  // ========================================

  const countFor = (department) =>
    employees.filter((employee) => belongsToDepartment(employee, department))
      .length;

  // ========================================
  // DEPARTMENT STATISTICS
  // ========================================

  const assignedEmployees = useMemo(() => {
    return employees.filter((employee) =>
      departments.some((department) =>
        belongsToDepartment(employee, department),
      ),
    ).length;
  }, [employees, departments]);

  const unassignedEmployees = employees.length - assignedEmployees;

  // ========================================
  // SEARCH DEPARTMENTS
  // ========================================

  const filteredDepartments = useMemo(() => {
    const search = normalize(query);

    return departments.filter((department) => {
      const text = normalize(
        `${getDepartmentName(department)}
         ${department.description || ""}
         ${getManagerName(department)}`,
      );

      return text.includes(search);
    });
  }, [departments, query]);

  // ========================================
  // FIELD VALIDATION
  // ========================================

  const validateField = (name, value) => {
    const cleanValue = String(value ?? "").trim();

    switch (name) {
      case "name":
        if (!cleanValue) {
          return "Department name is required.";
        }

        if (cleanValue.length < 2) {
          return "Department name must contain at least 2 characters.";
        }

        if (cleanValue.length > 100) {
          return "Department name cannot exceed 100 characters.";
        }

        if (!/^[\p{L}\p{N} &.,()/_'-]+$/u.test(cleanValue)) {
          return "Department name contains invalid characters.";
        }

        if (
          departments.some(
            (department) =>
              normalize(getDepartmentName(department)) ===
              normalize(cleanValue),
          )
        ) {
          return "A department with this name already exists.";
        }

        return "";

      case "description":
        if (cleanValue.length > 500) {
          return "Description cannot exceed 500 characters.";
        }

        return "";

      case "manager":
        if (cleanValue.length > 100) {
          return "Manager name cannot exceed 100 characters.";
        }

        if (cleanValue && cleanValue.length < 2) {
          return "Manager name must contain at least 2 characters.";
        }

        return "";

      default:
        return "";
    }
  };

  // ========================================
  // COMPLETE FORM VALIDATION
  // ========================================

  const validateForm = () => {
    const newErrors = {};

    Object.keys(form).forEach((field) => {
      const message = validateField(field, form[field]);

      if (message) {
        newErrors[field] = message;
      }
    });

    setErrors(newErrors);

    setTouched({
      name: true,
      description: true,
      manager: true,
    });

    return Object.keys(newErrors).length === 0;
  };

  // ========================================
  // INPUT CHANGE HANDLER
  // ========================================

  const change = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");

    if (touched[name]) {
      setErrors((previous) => ({
        ...previous,
        [name]: validateField(name, value),
      }));
    }
  };

  // ========================================
  // INPUT BLUR HANDLER
  // ========================================

  const handleBlur = (event) => {
    const { name, value } = event.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: validateField(name, value),
    }));
  };

  // ========================================
  // OPEN DEPARTMENT MODAL
  // ========================================

  const openModal = () => {
    setForm({ ...initialForm });
    setErrors({});
    setTouched({});
    setError("");
    setNotice("");
    setOpen(true);
  };

  // ========================================
  // CLOSE DEPARTMENT MODAL
  // ========================================

  const closeModal = () => {
    if (busy) return;

    setOpen(false);
    setForm({ ...initialForm });
    setErrors({});
    setTouched({});
    setError("");
  };

  // ========================================
  // API ERROR HANDLING
  // ========================================

  const getErrorMessage = (err) => {
    const status = err.response?.status;
    const message = err.response?.data?.message;

    if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT") {
      return "Request timed out. Please try again.";
    }

    if (status === 400) {
      return message || "Please check the department details.";
    }

    if (status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (status === 403) {
      return "You do not have permission to create departments.";
    }

    if (status === 409) {
      return message || "Department already exists.";
    }

    if (status >= 500) {
      return "Server error. Please try again later.";
    }

    if (err.request && !err.response) {
      return "Unable to connect to the PeopleDesk backend.";
    }

    return message || "Could not create department.";
  };

  // ========================================
  // CREATE DEPARTMENT
  // ========================================

  const submit = async (event) => {
    event.preventDefault();

    if (busy) return;

    setError("");
    setNotice("");

    if (!validateForm()) {
      return;
    }

    setBusy(true);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      manager: form.manager.trim(),
    };

    try {
      await departmentService.create(payload);

      setOpen(false);
      setForm({ ...initialForm });
      setErrors({});
      setTouched({});

      setNotice("Department created successfully.");

      await load();
    } catch (err) {
      if (err.response?.status === 409) {
        setErrors((previous) => ({
          ...previous,
          name:
            err.response?.data?.message ||
            "A department with this name already exists.",
        }));
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  // ========================================
  // STAT VALUE HELPER
  // ========================================

  const statValue = (value, services) => {
    if (loading) return "…";

    if (services.some((service) => failedServices.includes(service))) {
      return "—";
    }

    return value;
  };

  // ========================================
  // DEPARTMENTS UI
  // ========================================

  return (
    <>
      {/* PAGE HEADER */}
      <PageHeader
        title="Departments"
        subtitle="Create and organize the teams that make up your organization."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading || busy}
              title="Refresh departments"
              aria-label="Refresh departments"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={openModal}
              disabled={
                loading || busy || failedServices.includes("departments")
              }
            >
              <Plus size={17} />
              Add department
            </button>
          </div>
        }
      />

      {/* SUCCESS MESSAGE */}
      {notice && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} className="shrink-0" />

          {notice}
        </div>
      )}

      {/* API LOADING ERROR */}
      {loadError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <span>{loadError}</span>
          </div>

          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* STATISTICS CARDS */}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <DepartmentStatCard
          label="Total departments"
          value={statValue(departments.length, ["departments"])}
          icon={Building2}
          color="text-slate-950"
          background="bg-teal-50"
        />

        <DepartmentStatCard
          label="Employees assigned"
          value={statValue(assignedEmployees, ["departments", "employees"])}
          icon={UserCheck}
          color="text-emerald-700"
          background="bg-emerald-50"
        />

        <DepartmentStatCard
          label="Unassigned employees"
          value={statValue(unassignedEmployees, ["departments", "employees"])}
          icon={UserMinus}
          color="text-amber-700"
          background="bg-amber-50"
        />
      </div>

      {/* SEARCH BAR */}
      <div className="card mb-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search
              size={17}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />

            <input
              type="search"
              className="input pl-10"
              placeholder="Search departments..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search departments"
            />
          </div>

          <span className="text-xs font-medium text-slate-500">
            {loading
              ? "Loading departments..."
              : failedServices.includes("departments")
                ? "Department data unavailable"
                : `${filteredDepartments.length} of ${departments.length} departments`}
          </span>
        </div>
      </div>

      {/* DEPARTMENT LOADING STATE */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <DepartmentSkeleton key={item} />
          ))}
        </div>
      ) : filteredDepartments.length ? (
        <>
          {/* STALE DATA WARNING */}
          {failedServices.includes("departments") && (
            <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-700">
              Showing previously loaded department data.
            </div>
          )}

          {/* DEPARTMENT CARDS */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredDepartments.map((department, index) => {
              const name =
                getDepartmentName(department) || "Unnamed department";

              const manager = getManagerName(department);

              const memberCount = countFor(department);

              const departmentNumber = departments.indexOf(department) + 1;

              return (
                <article
                  key={getId(department) || name || index}
                  className="card flex flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* CARD HEADER */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`rounded-2xl p-3 ${
                        departmentColors[
                          (departmentNumber - 1) % departmentColors.length
                        ]
                      }`}
                    >
                      <Building2 size={22} />
                    </div>

                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      Department {String(departmentNumber).padStart(2, "0")}
                    </span>
                  </div>

                  {/* DEPARTMENT NAME */}
                  <h3 className="mt-5 break-words text-lg font-bold text-slate-900">
                    {name}
                  </h3>

                  {/* DESCRIPTION */}
                  <p className="mt-2 min-h-10 flex-1 break-words text-sm leading-5 text-slate-500">
                    {department.description ||
                      "No department description has been added."}
                  </p>

                  {/* TEAM MEMBER COUNT */}
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Users size={16} />
                      Team members
                    </div>

                    <span className="text-lg font-bold text-slate-900">
                      {failedServices.includes("employees") ? "—" : memberCount}
                    </span>
                  </div>

                  {/* DEPARTMENT MANAGER */}
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500">
                      <UserRound size={16} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">
                        Department manager
                      </p>

                      <p className="truncate text-xs font-semibold text-slate-700">
                        {manager || "Not assigned"}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <div className="card">
          <EmptyState
            title={
              failedServices.includes("departments")
                ? "Department data unavailable"
                : query
                  ? "No matching departments"
                  : "No departments yet"
            }
            description={
              failedServices.includes("departments")
                ? "Unable to load departments. Please try again."
                : query
                  ? "Try searching with a different department or manager name."
                  : "Create your first department to organize employee records."
            }
          />
        </div>
      )}

      {/* CREATE DEPARTMENT MODAL */}
      <Modal
        open={open}
        onClose={closeModal}
        title="Create department"
        description="Set up a new team in your organization."
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          {/* DEPARTMENT NAME */}
          <div>
            <Field
              label="Department name"
              name="name"
              value={form.name}
              onChange={change}
              onBlur={handleBlur}
              placeholder="e.g. Engineering"
              disabled={busy}
              maxLength={100}
              required
            />

            <FieldError message={errors.name} />
          </div>

          {/* DESCRIPTION */}
          <div>
            <Field
              label="Description"
              name="description"
              type="textarea"
              value={form.description}
              onChange={change}
              onBlur={handleBlur}
              placeholder="What does this team do?"
              disabled={busy}
              maxLength={500}
              rows={3}
            />

            <div className="mt-1 flex items-start justify-between gap-2">
              <FieldError message={errors.description} />

              <span className="ml-auto text-[11px] text-slate-400">
                {form.description.length}/500
              </span>
            </div>
          </div>

          {/* DEPARTMENT MANAGER */}
          <div>
            <Field
              label="Department manager"
              name="manager"
              value={form.manager}
              onChange={change}
              onBlur={handleBlur}
              placeholder="Enter manager name"
              disabled={busy}
              maxLength={100}
            />

            <FieldError message={errors.manager} />

            {!errors.manager && (
              <p className="mt-1.5 text-xs text-slate-400">
                Optional. You can assign a manager later.
              </p>
            )}
          </div>

          {/* API ERROR */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />

              <span>{error}</span>
            </div>
          )}

          {/* MODAL FOOTER */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeModal}
              disabled={busy}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={busy}
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Building2 size={16} />
                  Create department
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
