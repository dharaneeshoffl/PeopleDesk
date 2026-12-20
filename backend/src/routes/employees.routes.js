import { Router } from "express";

import db from "../config/db.js";

import { authenticate } from "../middleware/auth.middleware.js";

import { uploadEmployeeMiddleware } from "../middleware/upload.js";

import {
  uploadEmployeeImage,
  getEmployeeImageUrl,
  deleteEmployeeImage,
} from "../config/s3.js";

import { sendNotification } from "../services/sns.service.js";

const r = Router();

// ========================================
// AUTHENTICATION
// ========================================

r.use(authenticate);

// Apply your HR/Admin authorization middleware
// here before exposing employee management.

// ========================================
// EMPLOYEE VALIDATION
// ========================================

const validateEmployee = (body = {}) => {
  const name = String(body.name || "").trim();

  const email = String(body.email || "").trim();

  const role = String(body.role || "").trim();

  if (!name || !email || !role) {
    return "Name, email and role are required.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Please enter a valid email address.";
  }

  return null;
};

// ========================================
// FORMAT EMPLOYEE IMAGE URL
// ========================================

const formatEmployee = async (employee) => {
  if (!employee) return null;

  let imageUrl = null;

  if (employee.image_key) {
    try {
      imageUrl = await getEmployeeImageUrl(employee.image_key);
    } catch (error) {
      console.error("S3 signed URL generation failed:", error.message);
    }
  }

  return {
    ...employee,
    image_url: imageUrl,
  };
};

// ========================================
// SAFE SNS NOTIFICATION
// ========================================

const notify = async (subject, message) => {
  try {
    await sendNotification(subject, message);
  } catch (error) {
    console.error("SNS notification failed:", error.message);
  }
};

// ========================================
// SAFE S3 IMAGE DELETE
// ========================================

const removeImage = async (key) => {
  if (!key) return;

  try {
    await deleteEmployeeImage(key);
  } catch (error) {
    console.error("S3 image deletion failed:", error.message);
  }
};

// ========================================
// GET ALL EMPLOYEES
// GET /api/employees
// ========================================

r.get("/", async (req, res, next) => {
  try {
    const [employees] = await db.execute(`
      SELECT
        id,
        name,
        email,
        role,
        department,
        phone,
        status,
        image_key,
        created_at
      FROM employees
      ORDER BY id DESC
    `);

    const result = await Promise.all(employees.map(formatEmployee));

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// ========================================
// GET SINGLE EMPLOYEE
// GET /api/employees/:id
// ========================================

r.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const [employees] = await db.execute(
      "SELECT * FROM employees WHERE id = ?",
      [id],
    );

    if (!employees.length) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    const employee = await formatEmployee(employees[0]);

    return res.status(200).json(employee);
  } catch (error) {
    next(error);
  }
});

// ========================================
// CREATE EMPLOYEE
// POST /api/employees
// ========================================

r.post("/", uploadEmployeeMiddleware, async (req, res, next) => {
  let imageKey = null;
  let saved = false;

  try {
    const validationError = validateEmployee(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      name,
      email,
      role,
      department,
      phone,
      status = "Active",
    } = req.body;

    // Check duplicate employee email
    const [existing] = await db.execute(
      "SELECT id FROM employees WHERE email = ?",
      [email.trim()],
    );

    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: "An employee with this email already exists.",
      });
    }

    // Upload image to Amazon S3
    if (req.file) {
      imageKey = await uploadEmployeeImage(req.file);
    }

    // Insert employee into MariaDB
    const [result] = await db.execute(
      `INSERT INTO employees
        (
          name,
          email,
          role,
          department,
          phone,
          status,
          image_key
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        email.trim(),
        role.trim(),
        department || null,
        phone || null,
        status,
        imageKey,
      ],
    );

    saved = true;

    // Retrieve created employee
    const [employees] = await db.execute(
      "SELECT * FROM employees WHERE id = ?",
      [result.insertId],
    );

    // Send SNS notification
    await notify(
      "PeopleDesk - New Employee",
      `A new employee has been added.

Employee: ${name}
Role: ${role}
Department: ${department || "Not assigned"}
Status: ${status}

Please log in to PeopleDesk for more details.`,
    );

    const employee = await formatEmployee(employees[0]);

    return res.status(201).json(employee);
  } catch (error) {
    // Remove S3 image if database insert failed
    if (imageKey && !saved) {
      await removeImage(imageKey);
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Employee record already exists.",
      });
    }

    next(error);
  }
});

// ========================================
// UPDATE EMPLOYEE
// PUT /api/employees/:id
// ========================================

r.put("/:id", uploadEmployeeMiddleware, async (req, res, next) => {
  let newImageKey = null;
  let saved = false;

  try {
    const { id } = req.params;

    const validationError = validateEmployee(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      name,
      email,
      role,
      department,
      phone,
      status = "Active",
    } = req.body;

    // Check employee exists
    const [existing] = await db.execute(
      "SELECT * FROM employees WHERE id = ?",
      [id],
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    // Check duplicate email
    const [duplicate] = await db.execute(
      `SELECT id FROM employees
         WHERE email = ? AND id != ?`,
      [email.trim(), id],
    );

    if (duplicate.length) {
      return res.status(409).json({
        success: false,
        message: "This email is already assigned to another employee.",
      });
    }

    const oldImageKey = existing[0].image_key;

    let imageKey = oldImageKey;

    // Upload new image if provided
    if (req.file) {
      newImageKey = await uploadEmployeeImage(req.file);

      imageKey = newImageKey;
    }

    // Update employee in MariaDB
    const [result] = await db.execute(
      `UPDATE employees
         SET name = ?,
             email = ?,
             role = ?,
             department = ?,
             phone = ?,
             status = ?,
             image_key = ?
         WHERE id = ?`,
      [
        name.trim(),
        email.trim(),
        role.trim(),
        department || null,
        phone || null,
        status,
        imageKey,
        id,
      ],
    );

    if (!result.affectedRows) {
      if (newImageKey) {
        await removeImage(newImageKey);
      }

      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    saved = true;

    // Remove previous image after successful update
    if (newImageKey && oldImageKey && newImageKey !== oldImageKey) {
      await removeImage(oldImageKey);
    }

    // Retrieve updated employee
    const [employees] = await db.execute(
      "SELECT * FROM employees WHERE id = ?",
      [id],
    );

    // Send SNS notification
    await notify(
      "PeopleDesk - Employee Updated",
      `Employee details have been updated.

Employee: ${name}
Role: ${role}
Department: ${department || "Not assigned"}
Status: ${status}`,
    );

    const employee = await formatEmployee(employees[0]);

    return res.status(200).json(employee);
  } catch (error) {
    if (newImageKey && !saved) {
      await removeImage(newImageKey);
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Employee record already exists.",
      });
    }

    next(error);
  }
});

// ========================================
// DELETE EMPLOYEE
// DELETE /api/employees/:id
// ========================================

r.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    // Retrieve employee before deletion
    const [employees] = await db.execute(
      "SELECT * FROM employees WHERE id = ?",
      [id],
    );

    if (!employees.length) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    const employee = employees[0];

    // Delete employee from MariaDB
    const [result] = await db.execute("DELETE FROM employees WHERE id = ?", [
      id,
    ]);

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    // Delete employee image from S3
    if (employee.image_key) {
      await removeImage(employee.image_key);
    }

    // Send SNS notification
    await notify(
      "PeopleDesk - Employee Deleted",
      `An employee record has been deleted.

Employee: ${employee.name}
Role: ${employee.role}
Department: ${employee.department || "Not assigned"}`,
    );

    return res.status(200).json({
      success: true,
      message: "Employee deleted successfully.",
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        success: false,
        message: "This employee has related records and cannot be deleted.",
      });
    }

    next(error);
  }
});

export default r;
