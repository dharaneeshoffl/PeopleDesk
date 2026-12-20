import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import { authService } from "../services/peopleService";

const AuthContext = createContext(null);

const TOKEN_KEY = "peopledesk_token";
const USER_KEY = "peopledesk_user";

// ========================================
// CLEAR AUTHENTICATION SESSION
// ========================================

const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

// ========================================
// VALIDATE EMAIL ADDRESS
// ========================================

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// ========================================
// DECODE JWT PAYLOAD
// ========================================

const decodeToken = (token) => {
  if (!token || typeof token !== "string") {
    return null;
  }

  try {
    const parts = token.split(".");

    if (parts.length !== 3) {
      return null;
    }

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");

    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

    const bytes = Uint8Array.from(atob(paddedBase64), (character) =>
      character.charCodeAt(0),
    );

    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
};

// ========================================
// CHECK JWT TOKEN EXPIRATION
// ========================================

const isTokenValid = (token) => {
  const payload = decodeToken(token);

  if (
    !payload ||
    typeof payload.exp !== "number" ||
    !Number.isFinite(payload.exp)
  ) {
    return false;
  }

  const currentTime = Date.now() / 1000;

  if (typeof payload.nbf === "number" && payload.nbf > currentTime) {
    return false;
  }

  return payload.exp > currentTime;
};

// ========================================
// VALIDATE USER OBJECT
// ========================================

const isValidUser = (user) => {
  return Boolean(
    user &&
    typeof user === "object" &&
    !Array.isArray(user) &&
    !user.demo &&
    typeof user.email === "string" &&
    isValidEmail(user.email),
  );
};

// ========================================
// RESTORE EXISTING LOGIN SESSION
// ========================================

const getStoredSession = () => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);

    const storedUser = localStorage.getItem(USER_KEY);

    if (!isTokenValid(token) || !storedUser) {
      return null;
    }

    const user = JSON.parse(storedUser);

    if (!isValidUser(user)) {
      return null;
    }

    return {
      token,
      user,
    };
  } catch {
    return null;
  }
};

// ========================================
// API ERROR HANDLING
// ========================================

const getErrorMessage = (error, fallback) => {
  const status = error?.response?.status;

  const message = error?.response?.data?.message;

  // Request timeout
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "Request timed out. Please try again.";
  }

  // Validation error
  if (status === 400 || status === 422) {
    return message || "Please check your entered details.";
  }

  // Invalid login credentials
  if (status === 401) {
    return "Invalid email address or password.";
  }

  // Permission denied
  if (status === 403) {
    return message || "You do not have permission to access this account.";
  }

  // API endpoint not found
  if (status === 404) {
    return "Authentication API not found. Please check your backend configuration.";
  }

  // Duplicate email
  if (status === 409) {
    return "An account with this email already exists. Please sign in.";
  }

  // Too many requests
  if (status === 429) {
    return "Too many attempts. Please try again later.";
  }

  // Backend unavailable
  if (status === 502 || status === 503 || status === 504) {
    return "The backend server is temporarily unavailable. Please try again later.";
  }

  // Internal server error
  if (status >= 500) {
    return "Server error. Please try again later.";
  }

  // Backend connection failure
  if (error?.code === "ERR_NETWORK" || (error?.request && !error?.response)) {
    return "Unable to connect to the server. Please check your backend connection.";
  }

  return message || error?.message || fallback;
};

// ========================================
// AUTH PROVIDER
// ========================================

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getStoredSession);

  const [loading, setLoading] = useState(false);

  // Prevent duplicate authentication requests
  const requestInProgress = useRef(false);

  // Invalidate pending requests after logout
  const requestVersion = useRef(0);

  const user = session?.user || null;

  const token = session?.token || null;

  const isAuthenticated = Boolean(isValidUser(user) && isTokenValid(token));

  // ========================================
  // LOGOUT
  // ========================================

  const logout = useCallback(() => {
    requestVersion.current += 1;

    clearSession();

    setSession(null);
  }, []);

  // ========================================
  // SESSION VALIDATION
  // ========================================

  const checkSession = useCallback(() => {
    const storedSession = getStoredSession();

    if (!storedSession) {
      clearSession();

      setSession(null);

      return;
    }

    setSession((previous) => {
      if (
        previous?.token === storedSession.token &&
        JSON.stringify(previous?.user) === JSON.stringify(storedSession.user)
      ) {
        return previous;
      }

      return storedSession;
    });
  }, []);

  // ========================================
  // SESSION EVENT LISTENERS
  // ========================================

  useEffect(() => {
    // Validate session on application startup
    checkSession();

    // Validate when browser becomes active
    window.addEventListener("focus", checkSession);

    // Synchronize authentication across tabs
    const handleStorage = (event) => {
      if (
        event.key === TOKEN_KEY ||
        event.key === USER_KEY ||
        event.key === null
      ) {
        checkSession();
      }
    };

    window.addEventListener("storage", handleStorage);

    // Handle unauthorized API responses
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener("peopledesk:unauthorized", handleUnauthorized);

    // Check JWT expiration every 30 seconds
    const interval = setInterval(checkSession, 30000);

    return () => {
      window.removeEventListener("focus", checkSession);

      window.removeEventListener("storage", handleStorage);

      window.removeEventListener("peopledesk:unauthorized", handleUnauthorized);

      clearInterval(interval);
    };
  }, [checkSession, logout]);

  // ========================================
  // AUTOMATIC LOGOUT ON TOKEN EXPIRATION
  // ========================================

  useEffect(() => {
    if (!token) return;

    const payload = decodeToken(token);

    if (!payload || !isTokenValid(token)) {
      logout();
      return;
    }

    const remainingTime = payload.exp * 1000 - Date.now();

    const timeout = setTimeout(
      () => {
        checkSession();
      },
      Math.min(remainingTime, 2147483647),
    );

    return () => clearTimeout(timeout);
  }, [token, logout, checkSession]);

  // ========================================
  // LOGIN
  // ========================================

  const login = async (credentials) => {
    if (requestInProgress.current) {
      return {
        ok: false,
        message: "Please wait. A request is already in progress.",
      };
    }

    const email = credentials?.email?.trim() || "";

    const password = credentials?.password || "";

    // Required field validation
    if (!email || !password) {
      return {
        ok: false,
        message: "Email and password are required.",
      };
    }

    // Email validation
    if (!isValidEmail(email)) {
      return {
        ok: false,
        message: "Please enter a valid email address.",
      };
    }

    requestInProgress.current = true;

    const currentVersion = ++requestVersion.current;

    setLoading(true);

    try {
      // Send request to Express backend
      const result = await authService.login({
        email,
        password,
      });

      // Ignore a request completed after logout
      if (currentVersion !== requestVersion.current) {
        return {
          ok: false,
          message: "Login request was cancelled.",
        };
      }

      // Handle unsuccessful backend response
      if (result?.success === false || result?.ok === false) {
        return {
          ok: false,
          message: result.message || "Invalid email address or password.",
        };
      }

      // Support different API response formats
      const accessToken =
        result?.token ||
        result?.accessToken ||
        result?.access_token ||
        result?.data?.token ||
        result?.data?.accessToken ||
        result?.data?.access_token;

      const loggedUser = result?.user || result?.data?.user;

      // Reject missing or expired JWT
      if (!isTokenValid(accessToken)) {
        logout();

        return {
          ok: false,
          message: "Invalid or missing authentication token.",
        };
      }

      // Reject invalid user data
      if (!isValidUser(loggedUser)) {
        logout();

        return {
          ok: false,
          message: "Invalid user response from server.",
        };
      }

      // Store authenticated user and JWT
      localStorage.setItem(USER_KEY, JSON.stringify(loggedUser));

      localStorage.setItem(TOKEN_KEY, accessToken);

      // Update authentication state
      setSession({
        token: accessToken,
        user: loggedUser,
      });

      return {
        ok: true,
        user: loggedUser,
        message: "Login successful.",
      };
    } catch (error) {
      // Never create fake or demo authentication
      if (currentVersion === requestVersion.current) {
        logout();
      }

      return {
        ok: false,
        message: getErrorMessage(
          error,
          "Login failed. Please check your credentials.",
        ),
      };
    } finally {
      requestInProgress.current = false;

      setLoading(false);
    }
  };

  // ========================================
  // REGISTER / SIGNUP
  // ========================================

  const register = async (payload) => {
    if (requestInProgress.current) {
      return {
        ok: false,
        message: "Please wait. A request is already in progress.",
      };
    }

    const name = payload?.name?.trim() || "";

    const email = payload?.email?.trim() || "";

    const password = payload?.password || "";

    // Required field validation
    if (!name || !email || !password) {
      return {
        ok: false,
        message: "All fields are required.",
      };
    }

    // Name validation
    if (name.length < 3 || name.length > 100) {
      return {
        ok: false,
        message: "Full name must contain between 3 and 100 characters.",
      };
    }

    // Email validation
    if (!isValidEmail(email)) {
      return {
        ok: false,
        message: "Please enter a valid email address.",
      };
    }

    // Password length validation
    if (password.length < 8) {
      return {
        ok: false,
        message: "Password must contain at least 8 characters.",
      };
    }

    // Password strength validation
    if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      return {
        ok: false,
        message:
          "Password must contain uppercase, lowercase, number and special characters.",
      };
    }

    // bcrypt password input limit
    if (new TextEncoder().encode(password).length > 72) {
      return {
        ok: false,
        message: "Password cannot exceed 72 bytes.",
      };
    }

    // Optional confirm password validation
    if (
      payload.confirmPassword !== undefined &&
      payload.confirmPassword !== password
    ) {
      return {
        ok: false,
        message: "Passwords do not match.",
      };
    }

    requestInProgress.current = true;

    const currentVersion = ++requestVersion.current;

    setLoading(true);

    try {
      // Create account in RDS through Express API
      const result = await authService.register({
        name,
        email,
        password,
      });

      if (currentVersion !== requestVersion.current) {
        return {
          ok: false,
          message: "Registration request was cancelled.",
        };
      }

      // Check unsuccessful registration response
      if (result?.success === false || result?.ok === false) {
        return {
          ok: false,
          message: result.message || "Registration failed. Please try again.",
        };
      }

      // IMPORTANT:
      // Registration must not automatically log in.
      // Do not save any registration JWT.
      logout();

      return {
        ok: true,
        data: result,
        email,
        message: "Account created successfully. Please sign in.",
      };
    } catch (error) {
      return {
        ok: false,
        message: getErrorMessage(
          error,
          "Registration failed. Please try again.",
        ),
      };
    } finally {
      requestInProgress.current = false;

      setLoading(false);
    }
  };

  // ========================================
  // CONTEXT VALUES
  // ========================================

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ========================================
// CUSTOM AUTH HOOK
// ========================================

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
};

export default AuthProvider;
