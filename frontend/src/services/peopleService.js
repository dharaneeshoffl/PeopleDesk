import api from "./api";

// ========================================
// API RESPONSE VALIDATION
// ========================================

const responseData = (response) => {
  const body = response?.data;

  // Handle unsuccessful API responses
  // even when the HTTP status is 200
  if (body?.success === false || body?.ok === false) {
    const error = new Error(body.message || "API request failed.");

    error.response = response;

    throw error;
  }

  return body;
};

// ========================================
// NORMALIZE API LIST RESPONSES
// ========================================

const listFrom = (response) => {
  const body = responseData(response);

  // Direct array response
  if (Array.isArray(body)) {
    return body;
  }

  // Standard response structures
  if (Array.isArray(body?.data)) {
    return body.data;
  }

  if (Array.isArray(body?.items)) {
    return body.items;
  }

  if (Array.isArray(body?.results)) {
    return body.results;
  }

  if (Array.isArray(body?.records)) {
    return body.records;
  }

  // Nested response structures
  if (Array.isArray(body?.data?.items)) {
    return body.data.items;
  }

  if (Array.isArray(body?.data?.results)) {
    return body.data.results;
  }

  if (Array.isArray(body?.data?.records)) {
    return body.data.records;
  }

  // Resource-specific response structures
  const resourceKeys = [
    "employees",
    "departments",
    "attendance",
    "leaves",
    "requests",
  ];

  for (const key of resourceKeys) {
    if (Array.isArray(body?.[key])) {
      return body[key];
    }

    if (Array.isArray(body?.data?.[key])) {
      return body.data[key];
    }
  }

  // Handle empty HTTP response
  if (response?.status === 204) {
    return [];
  }

  // Do not silently display an empty list
  // when the backend response is invalid
  const error = new Error("Invalid list response received from the server.");

  error.response = response;

  throw error;
};

// ========================================
// JSON AND FORMDATA REQUEST CONFIGURATION
// ========================================

const requestConfig = (payload) => {
  const isFormData =
    typeof FormData !== "undefined" && payload instanceof FormData;

  if (isFormData) {
    return {
      headers: {
        "Content-Type": undefined,
      },
    };
  }

  return {
    headers: {
      "Content-Type": "application/json",
    },
  };
};

// ========================================
// RECORD ID VALIDATION
// ========================================

const validateId = (id, resource = "Record") => {
  const validType = typeof id === "string" || typeof id === "number";

  if (
    !validType ||
    String(id).trim() === "" ||
    (typeof id === "number" && !Number.isFinite(id))
  ) {
    throw new Error(`${resource} ID is required.`);
  }

  return encodeURIComponent(String(id).trim());
};

// ========================================
// PAYLOAD VALIDATION
// ========================================

const validatePayload = (payload) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Invalid request payload.");
  }

  return payload;
};

// ========================================
// AUTHENTICATION SERVICE
// JWT Authentication + Amazon RDS
// ========================================

export const authService = {
  // Login user
  login: async (payload) => {
    validatePayload(payload);

    const response = await api.post(
      "/auth/login",
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },

  // Register user
  register: async (payload) => {
    validatePayload(payload);

    const response = await api.post(
      "/auth/register",
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },
};

// ========================================
// EMPLOYEE SERVICE
// Amazon RDS + Amazon S3 + Amazon SNS
// ========================================

export const employeeService = {
  // Get all employees
  list: async () => {
    const response = await api.get("/employees");

    return listFrom(response);
  },

  // Get single employee
  getById: async (id) => {
    const employeeId = validateId(id, "Employee");

    const response = await api.get(`/employees/${employeeId}`);

    return responseData(response);
  },

  // Create employee with optional S3 image
  create: async (payload) => {
    validatePayload(payload);

    const response = await api.post(
      "/employees",
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },

  // Update employee with optional S3 image
  update: async (id, payload) => {
    const employeeId = validateId(id, "Employee");

    validatePayload(payload);

    const response = await api.put(
      `/employees/${employeeId}`,
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },

  // Delete employee and associated S3 image
  remove: async (id) => {
    const employeeId = validateId(id, "Employee");

    const response = await api.delete(`/employees/${employeeId}`);

    return responseData(response);
  },
};

// ========================================
// DEPARTMENT SERVICE
// Amazon RDS MariaDB
// ========================================

export const departmentService = {
  // Get all departments
  list: async () => {
    const response = await api.get("/departments");

    return listFrom(response);
  },

  // Create department
  create: async (payload) => {
    validatePayload(payload);

    const response = await api.post(
      "/departments",
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },
};

// ========================================
// ATTENDANCE SERVICE
// Amazon RDS MariaDB
// ========================================

export const attendanceService = {
  // Get all attendance records
  list: async () => {
    const response = await api.get("/attendance");

    return listFrom(response);
  },

  // Create attendance record
  create: async (payload) => {
    validatePayload(payload);

    const response = await api.post(
      "/attendance",
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },
};

// ========================================
// LEAVE SERVICE
// Amazon RDS + Amazon SNS
// ========================================

export const leaveService = {
  // Get all leave requests
  list: async () => {
    const response = await api.get("/leaves");

    return listFrom(response);
  },

  // Create leave request
  create: async (payload) => {
    validatePayload(payload);

    const response = await api.post("/leaves", payload, requestConfig(payload));

    return responseData(response);
  },

  // Approve or reject leave request
  updateStatus: async (id, status) => {
    const leaveId = validateId(id, "Leave request");

    const normalizedStatus = String(status ?? "")
      .trim()
      .toLowerCase();

    const allowedStatuses = {
      approved: "Approved",
      rejected: "Rejected",
    };

    if (
      !Object.prototype.hasOwnProperty.call(allowedStatuses, normalizedStatus)
    ) {
      throw new Error("Invalid leave status. Select Approved or Rejected.");
    }

    const payload = {
      status: allowedStatuses[normalizedStatus],
    };

    const response = await api.patch(
      `/leaves/${leaveId}/status`,
      payload,
      requestConfig(payload),
    );

    return responseData(response);
  },
};
