"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { request, RequestError } from "./client-api";

export interface Address {
  fullName: string;
  address: string;
  city: string;
  province: string;
  postalCode?: string;
  phone: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  addresses?: Address[] | null;
}

interface AuthContextType {
  customer: Customer | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string; phone?: string }) => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string; addresses?: Address[] }) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const TOKEN_KEY = "varkaya-customer-token";
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setCustomer(null);
  }, []);

  const loadProfile = useCallback(async (saved: string) => {
    try {
      setCustomer(await request<Customer>("/api/customer/me", { token: saved }));
      setToken(saved);
    } catch (err) {
      // Only an expired session signs the shopper out. A weak connection must not.
      if (err instanceof RequestError && err.status === 401) logout();
    }
  }, [logout]);

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) loadProfile(saved).finally(() => setLoading(false));
    else setLoading(false);
  }, [loadProfile]);

  async function start(path: string, body: unknown) {
    const data = await request<{ token: string; customer: Customer }>(path, { method: "POST", body });
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setCustomer(data.customer);
    void loadProfile(data.token);
  }

  return (
    <AuthContext.Provider
      value={{
        customer, token, loading, logout,
        login: (email, password) => start("/api/customer/login", { email, password }),
        register: (data) => start("/api/customer/register", data),
        updateProfile: async (data) => setCustomer(await request<Customer>("/api/customer/me", { method: "PUT", body: data, token })),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
