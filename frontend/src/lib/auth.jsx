import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);
const TOKEN_KEY = "docuscan_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setBackendError(false);
    try {
      const res = await api("/auth/me");
      setUser(res.user || null);
    } catch (err) {
      // Network failure / server down vs. simply logged out.
      if (err instanceof TypeError || !err.status) {
        setBackendError(true);
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUnauthorized = () => {
      setUser(null);
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {}
    };
    window.addEventListener("docuscan:unauthorized", onUnauthorized);
    return () => window.removeEventListener("docuscan:unauthorized", onUnauthorized);
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const res = await api("/auth/login", { method: "POST", body: { email, password } });
    setUser(res.user);
    // Store token in localStorage as fallback for cross-origin scenarios
    if (res.token) {
      try {
        localStorage.setItem(TOKEN_KEY, res.token);
      } catch {}
    }
    return res.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const res = await api("/auth/register", { method: "POST", body: { name, email, password } });
    setUser(res.user);
    // Store token in localStorage as fallback for cross-origin scenarios
    if (res.token) {
      try {
        localStorage.setItem(TOKEN_KEY, res.token);
      } catch {}
    }
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {}
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, backendError, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
