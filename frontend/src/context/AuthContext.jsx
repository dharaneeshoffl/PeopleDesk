import { createContext, useContext, useMemo, useState } from "react";
import { authService } from "../services/peopleService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("peopledesk_user") || "null"); }
    catch { return null; }
  });

  const login = async (credentials) => {
    try {
      const result = await authService.login(credentials);
      const token = result?.token || result?.accessToken || result?.data?.token;
      const loggedUser = result?.user || result?.data?.user || {
        name: credentials.email?.split("@")[0] || "Administrator",
        email: credentials.email,
        role: "Administrator",
      };
      if (token) localStorage.setItem("peopledesk_token", token);
      localStorage.setItem("peopledesk_user", JSON.stringify(loggedUser));
      setUser(loggedUser);
      return { ok: true, user: loggedUser };
    } catch (error) {
      // Demo preview keeps the UI usable while no backend is connected.
      if (!error.response) {
        const demoUser = { name: credentials.email?.split("@")[0] || "Administrator", email: credentials.email, role: "Administrator", demo: true };
        localStorage.setItem("peopledesk_user", JSON.stringify(demoUser));
        setUser(demoUser);
        return { ok: true, user: demoUser, demo: true };
      }
      return { ok: false, message: error.response?.data?.message || "Login failed. Check your credentials." };
    }
  };

  const register = async (payload) => {
    try {
      const result = await authService.register(payload);
      return { ok: true, data: result };
    } catch (error) {
      return { ok: false, message: error.response?.data?.message || "Registration failed. Check the backend API." };
    }
  };

  const logout = () => {
    localStorage.removeItem("peopledesk_token");
    localStorage.removeItem("peopledesk_user");
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, register, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
