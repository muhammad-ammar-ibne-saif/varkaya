"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { api } from "@/lib/api";

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextType {
  admin: Admin | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  admin: null,
  loading: true,
  login: async () => {},
  logout: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = localStorage.getItem("varkaya_token");
    if (!token) {
      setLoading(false);
      if (pathname !== "/login") router.push("/login");
      return;
    }

    api<Admin>("/api/auth/me")
      .then((data) => {
        setAdmin(data);
        if (pathname === "/login") router.push("/");
      })
      .catch(() => {
        localStorage.removeItem("varkaya_token");
        if (pathname !== "/login") router.push("/login");
      })
      .finally(() => setLoading(false));
  }, [pathname, router]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ token: string; admin: Admin }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("varkaya_token", data.token);
    setAdmin(data.admin);
    router.push("/");
  }, [router]);

  const logout = useCallback(() => {
    localStorage.removeItem("varkaya_token");
    setAdmin(null);
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
