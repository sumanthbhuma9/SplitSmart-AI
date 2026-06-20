import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService.js";
import { clearAuth, getStorage } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("user") || sessionStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || sessionStorage.getItem("token")
  );
  const [loading, setLoading] = useState(false);

  // Refresh profile if we have a token but no user
  useEffect(() => {
    if (token && !user) {
      authService
        .profile()
        .then((res) => {
          if (res?.user) {
            setUser(res.user);
            const storage = getStorage();
            storage.setItem("user", JSON.stringify(res.user));
          }
        })
        .catch(() => {});
    }
  }, [token, user]);

  const login = useCallback(async (email, password, remember = true) => {
    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      setToken(res.token);
      setUser(res.user);
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("token", res.token);
      storage.setItem("user", JSON.stringify(res.user));
      // Store refresh token in the same storage
      if (res.refreshToken) {
        storage.setItem("refreshToken", res.refreshToken);
      }
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    setLoading(true);
    try {
      const res = await authService.register({ name, email, password });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem("token", res.token);
      localStorage.setItem("user", JSON.stringify(res.user));
      if (res.refreshToken) {
        localStorage.setItem("refreshToken", res.refreshToken);
      }
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    // Call backend logout to invalidate refresh token
    try {
      const refreshToken =
        localStorage.getItem("refreshToken") || sessionStorage.getItem("refreshToken");
      if (refreshToken) {
        await authService.logout({ refreshToken });
      }
    } catch {
      // Ignore errors — we're logging out anyway
    }
    setToken(null);
    setUser(null);
    clearAuth();
  }, []);

  const updateProfile = useCallback(async (name, email, password) => {
    setLoading(true);
    try {
      const res = await authService.updateProfile({ name, email, password });
      setToken(res.token);
      setUser(res.user);
      const storage = getStorage();
      storage.setItem("token", res.token);
      storage.setItem("user", JSON.stringify(res.user));
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: !!token,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, token, loading, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
