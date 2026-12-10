"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) { setError("Email is required"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Please enter a valid email"); return; }
    if (!password) { setError("Password is required"); return; }
    setLoading(true);
    try {
      await login(email, password);
      router.push("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-8 py-24">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark text-center mb-2">Welcome Back</h1>
      <p className="text-sm text-varkaya-text-light text-center mb-8">Sign in to your Varkaya account</p>

      {error && <div className="bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="your@email.com" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="Enter your password" />
        </div>
        <button type="submit" disabled={loading} className="w-full py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 disabled:opacity-50">
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="text-sm text-center mt-6 text-varkaya-text-light">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-varkaya-primary hover:underline font-medium">Create one</Link>
      </p>
    </div>
  );
}
