import axios from "axios";

// ========================================
// AXIOS CONFIGURATION
// ========================================

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "http://localhost:5000/api" : "/api"),

  timeout: 30000,
});

const TOKEN_KEY = "peopledesk_token";
const USER_KEY = "peopledesk_user";

// ========================================
// CLEAR AUTHENTICATION SESSION
// ========================================

const clearAuthSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  // Notify AuthContext immediately
  window.dispatchEvent(new Event("peopledesk:unauthorized"));
};

// ========================================
// REQUEST INTERCEPTOR
// ========================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);

    // Identify public authentication endpoints
    const isAuthRequest =
      config.url === "/auth/login" || config.url === "/auth/register";

    // Attach JWT only to protected requests
    if (token && !isAuthRequest) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Remove old authorization from public requests
    if (isAuthRequest) {
      config.headers.delete("Authorization");
    }

    // Support AWS S3 employee image uploads
    if (config.data instanceof FormData) {
      config.headers.delete("Content-Type");
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  },
);

// ========================================
// RESPONSE INTERCEPTOR
// ========================================

api.interceptors.response.use(
  (response) => {
    return response;
  },

  (error) => {
    const status = error.response?.status;

    const requestUrl = error.config?.url;

    const isAuthRequest =
      requestUrl === "/auth/login" || requestUrl === "/auth/register";

    // ========================================
    // 401 - UNAUTHORIZED
    // ========================================

    if (status === 401) {
      // Invalid login credentials should be handled
      // by LoginPage and AuthContext.
      if (!isAuthRequest) {
        clearAuthSession();

        console.warn("Session expired or unauthorized. Please sign in again.");
      }
    }

    // ========================================
    // 403 - FORBIDDEN
    // ========================================

    if (status === 403) {
      console.error("Access denied. You do not have permission.");
    }

    // ========================================
    // 404 - NOT FOUND
    // ========================================

    if (status === 404) {
      console.error("Requested API endpoint was not found:", requestUrl);
    }

    // ========================================
    // 409 - CONFLICT
    // ========================================

    if (status === 409) {
      console.warn(
        error.response?.data?.message || "The requested record already exists.",
      );
    }

    // ========================================
    // 429 - TOO MANY REQUESTS
    // ========================================

    if (status === 429) {
      console.warn("Too many requests. Please try again later.");
    }

    // ========================================
    // 500 - SERVER ERROR
    // ========================================

    if (status >= 500) {
      console.error("PeopleDesk backend server error.");
    }

    // ========================================
    // REQUEST TIMEOUT
    // ========================================

    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      console.error("Request timeout. Please try again.");
    }

    // ========================================
    // NETWORK CONNECTION ERROR
    // ========================================
    else if (!error.response && error.request) {
      console.error("Unable to connect to PeopleDesk backend:", error.message);
    }

    // Return error to AuthContext or page component
    return Promise.reject(error);
  },
);

export default api;
