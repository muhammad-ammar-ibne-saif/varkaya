"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) { setError("Full name is required"); return; }
    if (!form.email.trim()) { setError("Email is required"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError("Please enter a valid email"); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return; }
    if (form.password !== form.confirm) { setError("Passwords do not match"); return; }
    if (form.phone && !/^0[3]\d{2}-?\d{7}$/.test(form.phone.replace(/\s/g, ""))) { setError("Enter a valid Pakistani phone (03XX-XXXXXXX)"); return; }

    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, phone: form.phone || undefined });
      router.push("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-8 py-24">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark text-center mb-2">Create Account</h1>
      <p className="text-sm text-varkaya-text-light text-center mb-8">Join Varkaya for a personalized fashion experience</p>

      {error && <div className="bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Full Name</label>
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="Your full name" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="your@email.com" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Phone (Optional)</label>
          <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="03XX-XXXXXXX" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Password</label>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="At least 6 characters" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Confirm Password</label>
          <input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required className="w-full px-4 py-3 border border-gray-200 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="Confirm your password" />
        </div>
        <button type="submit" disabled={loading} className="w-full py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 disabled:opacity-50">
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <p className="text-sm text-center mt-6 text-varkaya-text-light">
        Already have an account?{" "}
        <Link href="/login" className="text-varkaya-primary hover:underline font-medium">Sign in</Link>
      </p>
    </div>
  );
}
