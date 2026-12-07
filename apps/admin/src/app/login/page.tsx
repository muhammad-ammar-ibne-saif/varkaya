"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth-provider";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1E0F0A] via-[#7B2332] to-[#1E0F0A]">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h1 className="font-heading text-4xl font-semibold tracking-[0.14em] text-[#FFFAF5]">
            VARKAYA
          </h1>
          <p className="text-sm text-white/40 mt-2 tracking-wider">Content Management System</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white/95 backdrop-blur-sm rounded-lg shadow-2xl p-8"
        >
          <h2 className="text-xl font-semibold text-[#1E0F0A] mb-1">Welcome back</h2>
          <p className="text-sm text-gray-500 mb-6">Sign in to manage your store</p>

          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5 tracking-wider uppercase">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded text-sm focus:outline-none focus:border-[#7B2332] focus:ring-1 focus:ring-[#7B2332] transition-colors"
                placeholder="admin@varkaya.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5 tracking-wider uppercase">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded text-sm focus:outline-none focus:border-[#7B2332] focus:ring-1 focus:ring-[#7B2332] transition-colors"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-3.5 bg-[#7B2332] text-white text-xs tracking-[0.1em] uppercase font-semibold rounded hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="text-center text-xs text-gray-400 mt-6">
            Varkaya Admin Panel · v0.1.0
          </p>
        </form>
      </div>
    </div>
  );
}
