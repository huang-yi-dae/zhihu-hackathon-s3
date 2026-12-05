"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authNoticeFromLocation, clearAuthParams } from "./auth-feedback";
import type { AuthUser } from "./types";
import { isAuthUser } from "./validation";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  loggingOut: boolean;
  notice: string;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    function finish(confirmedUser: AuthUser | null) {
      if (!active) return;
      setUser(confirmedUser);
      setLoading(false);
      const url = new URL(window.location.href);
      setNotice(authNoticeFromLocation(url.search, confirmedUser));
      if (clearAuthParams(url)) {
        window.history.replaceState(
          window.history.state,
          "",
          `${url.pathname}${url.search}${url.hash}`,
        );
      }
    }

    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) throw new Error("auth_me_failed");
        const payload: unknown = await response.json();
        if (typeof payload !== "object" || payload === null) throw new Error("auth_me_failed");
        const candidate = (payload as { user?: unknown }).user;
        finish(isAuthUser(candidate) ? candidate : null);
      } catch {
        finish(null);
      }
    }
    void loadUser();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  const logout = useCallback(async () => {
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("auth_logout_failed");
      setUser(null);
      setNotice("已退出本站知乎登录；本机关册不受影响。");
    } catch {
      setNotice("退出失败，请稍后重试。");
    } finally {
      setLoggingOut(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, loggingOut, notice, logout }),
    [user, loading, loggingOut, notice, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
