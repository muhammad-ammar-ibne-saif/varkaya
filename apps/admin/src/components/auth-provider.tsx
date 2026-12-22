"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, errorText, getToken, setToken, SIGNED_OUT_EVENT } from "@/lib/api";

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextType {
  admin: Admin | null;
  loading: boolean;
  /** Set when the session could not be checked, for example because the server is down. */
  error: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({ admin: null, loading: true, error: "", login: async () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const onLoginPage = usePathname() === "/login";

  useEffect(() => {
    if (!getToken()) return setLoading(false);
    // A failure other than a rejected session keeps the token, so a short outage does not sign anyone out.
    api<Admin>("/api/auth/me").then(setAdmin).catch((err) => { if (getToken()) setError(errorText(err)); }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const signedOut = () => setAdmin(null);
    window.addEventListener(SIGNED_OUT_EVENT, signedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, signedOut);
  }, []);

  useEffect(() => {
    if (loading || error) return;
    if (!admin && !onLoginPage) router.replace("/login");
    if (admin && onLoginPage) router.replace("/");
  }, [admin, loading, error, onLoginPage, router]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ token: string; admin: Admin }>("/api/auth/login", { method: "POST", body: { email, password } });
    setToken(data.token);
    setError("");
    setAdmin(data.admin);
  }, []);

  const logout = useCallback(async () => {
    // This device should stop receiving order details once nobody is signed in on it.
    try {
      const subscription = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
      if (subscription) {
        await api("/api/admin/notifications/push-unsubscribe", { method: "POST", body: { endpoint: subscription.endpoint } });
        await subscription.unsubscribe();
      }
    } catch {}
    setToken(null);
    setAdmin(null);
  }, []);

  return <AuthContext.Provider value={{ admin, loading, error, login, logout }}>{children}</AuthContext.Provider>;
}
