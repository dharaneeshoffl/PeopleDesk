import { useEffect, useMemo, useState } from "react";
import {
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";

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

const avatarColors = [
  "bg-teal-100 text-teal-800",
  "bg-blue-100 text-blue-800",
  "bg-violet-100 text-violet-800",
  "bg-amber-100 text-amber-800",
];

function EmployeeAvatar({ person, index }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [person.image_url]);

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center
      justify-center overflow-hidden rounded-xl
      ${avatarColors[index % 4]} text-xs font-bold`}
    >
      {person.image_url && !failed ? (
        <img
          src={person.image_url}
          alt={person.name || person.fullName || "Employee"}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        initials(person.name || person.fullName)
      )}
    </div>
  );
}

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

  // Employee image states
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");

  // Load employees and departments
  const load = async () => {
    const [people, teams] = await Promise.allSettled([
      employeeService.list(),
      departmentService.list(),
    ]);

    if (people.status === "fulfilled") {
      setEmployees(people.value);
    } else {
      setError("Could not load employees.");
    }

    if (teams.status === "fulfilled") {
      setDepartments(teams.value);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Generate local image preview
  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);

    setImagePreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [selectedImage]);

  // Search employees
  const filtered = useMemo(
    () =>
      employees.filter((person) =>
        `${person.name || person.fullName || ""}
         ${person.email || ""}
         ${person.role || ""}
         ${person.department || person.departmentName || ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [employees, query],
  );

  // Select employee image
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    setImageError("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setImageError("Only JPG, PNG and WEBP images are allowed.");

      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image size must not exceed 5 MB.");

      event.target.value = "";
      return;
    }

    setSelectedImage(file);

    // Allow selecting the same file again
    event.target.value = "";
  };

  // Remove selected image
  const removeSelectedImage = () => {
    setSelectedImage(null);
    setImagePreview("");
    setImageError("");
  };

  // Open create employee modal
  const openCreate = () => {
    setEditing(null);
    setForm({ ...blank });
    setSelectedImage(null);
    setImagePreview("");
    setImageError("");
    setError("");
    setNotice("");
    setModal(true);
  };

  // Open edit employee modal
  const openEdit = (person) => {
    setEditing(person);

    setForm({
      name: person.name || person.fullName || "",
      email: person.email || "",
      role: person.role || "",
      department: person.department || person.departmentName || "",
      phone: person.phone || "",
      status: person.status || "Active",
    });

    setSelectedImage(null);
    setImagePreview("");
    setImageError("");
    setError("");
    setNotice("");
    setModal(true);
  };

  // Close employee modal
  const closeModal = () => {
    if (busy) return;

    setModal(false);
    setEditing(null);
    setForm({ ...blank });
    setSelectedImage(null);
    setImagePreview("");
    setImageError("");
    setError("");
  };

  // Create or update employee
  const submit = async (event) => {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      // Send employee details using FormData
      const formData = new FormData();

      formData.append("name", form.name.trim());
      formData.append("email", form.email.trim());
      formData.append("role", form.role.trim());
      formData.append("department", form.department || "");
      formData.append("phone", form.phone || "");
      formData.append("status", form.status || "Active");

      // Image field for Multer and Amazon S3
      if (selectedImage) {
        formData.append("image", selectedImage);
      }

      if (editing) {
        await employeeService.update(getId(editing), formData);
      } else {
        await employeeService.create(formData);
      }

      setModal(false);

      setNotice(
        editing
          ? "Employee updated successfully."
          : "Employee added successfully.",
      );

      setEditing(null);
      setForm({ ...blank });
      setSelectedImage(null);
      setImagePreview("");
      setImageError("");

      await load();
    } catch (e) {
      console.error("Employee save error:", e);

      setError(
        e.response?.data?.message ||
          "Could not save employee. Check your backend API and AWS configuration.",
      );
    } finally {
      setBusy(false);
    }
  };

  // Delete employee
  const remove = async (person) => {
    if (
      !window.confirm(
        `Delete ${person.name || person.fullName || "this employee"}?`,
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    try {
      await employeeService.remove(getId(person));

      setNotice("Employee deleted.");

      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not delete employee.");
    }
  };

  // Update form fields
  const change = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Manage your employee directory, roles, and team details."
        action={
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={17} />
            Add employee
          </button>
        }
      />

      {/* Success and error messages */}
      {(notice || error) && (
        <div
          className={`mb-4 rounded-xl px-4 py-3 text-sm ${
            error
              ? "bg-rose-50 text-rose-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {error || notice}
        </div>
      )}

      {/* Employee table */}
      <div className="card overflow-hidden">
        {/* Search header */}
        <div
          className="flex flex-col gap-3 border-b
                        border-slate-100 p-4 sm:flex-row
                        sm:items-center sm:justify-between sm:px-5"
        >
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
              <thead
                className="bg-slate-50 text-[11px]
                                uppercase tracking-wider text-slate-500"
              >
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
                    {/* Employee profile */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar person={person} index={index} />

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

                    {/* Employee role */}
                    <td className="px-4 py-4 text-slate-600">
                      {person.role || "—"}
                    </td>

                    {/* Department */}
                    <td className="px-4 py-4 text-slate-600">
                      {person.department || person.departmentName || "—"}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4">
                      <StatusBadge status={person.status || "Active"} />
                    </td>

                    {/* Phone */}
                    <td className="px-4 py-4 text-slate-600">
                      {person.phone || "—"}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          title="Edit"
                          onClick={() => openEdit(person)}
                          className="rounded-lg p-2 text-slate-500
                                     hover:bg-teal-50 hover:text-teal-700"
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          title="Delete"
                          onClick={() => remove(person)}
                          className="rounded-lg p-2 text-slate-500
                                     hover:bg-rose-50 hover:text-rose-600"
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

      {/* Add / Edit employee modal */}
      <Modal
        open={modal}
        onClose={closeModal}
        title={editing ? "Edit employee" : "Add employee"}
        description="Enter the employee details below."
      >
        <form
          onSubmit={submit}
          className="space-y-4"
          encType="multipart/form-data"
        >
          {/* Employee image upload */}
          <div
            className="flex flex-col items-center gap-3
                          rounded-xl border border-slate-200
                          bg-slate-50/60 p-4"
          >
            <div className="relative">
              <div
                className="flex h-24 w-24 items-center
                              justify-center overflow-hidden
                              rounded-2xl border-2 border-white
                              bg-teal-100 shadow-sm"
              >
                {imagePreview || editing?.image_url ? (
                  <img
                    src={imagePreview || editing?.image_url}
                    alt="Employee profile"
                    className="h-full w-full object-cover"
                  />
                ) : form.name ? (
                  <span className="text-2xl font-bold text-teal-700">
                    {initials(form.name)}
                  </span>
                ) : (
                  <UserRound size={38} className="text-teal-600" />
                )}
              </div>

              {selectedImage && (
                <button
                  type="button"
                  title="Remove selected image"
                  disabled={busy}
                  onClick={removeSelectedImage}
                  className="absolute -right-2 -top-2
                             flex h-6 w-6 items-center
                             justify-center rounded-full
                             bg-rose-500 text-white shadow-sm
                             hover:bg-rose-600 disabled:opacity-50"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <label
              className={`inline-flex items-center gap-2
                         rounded-lg border border-teal-200
                         bg-white px-4 py-2 text-xs
                         font-semibold text-teal-700
                         transition hover:bg-teal-50 ${
                           busy
                             ? "cursor-not-allowed opacity-50"
                             : "cursor-pointer"
                         }`}
            >
              <Upload size={15} />

              {selectedImage || editing?.image_url
                ? "Change profile image"
                : "Upload profile image"}

              <input
                type="file"
                name="image"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                disabled={busy}
                className="hidden"
              />
            </label>

            {selectedImage ? (
              <p className="max-w-full truncate text-xs text-teal-700">
                {selectedImage.name}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                JPG, PNG or WEBP · Max 5 MB
              </p>
            )}

            {imageError && (
              <p className="text-xs text-rose-600">{imageError}</p>
            )}
          </div>

          {/* Employee form fields */}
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

          {/* Modal footer */}
          <div
            className="flex justify-end gap-3
                          border-t border-slate-100 pt-4"
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={closeModal}
              disabled={busy}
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
