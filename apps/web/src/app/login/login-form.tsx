"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthCard, FormError } from "@/components/auth-card";
import { Field } from "@/components/field";
import { useAuth } from "@/lib/auth-context";
import { errorMessage } from "@/lib/client-api";

export function LoginForm({ next }: { next: string }) {
  const { login, customer } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Runs after a successful sign-in, and for visitors who already are signed in.
  useEffect(() => { if (customer) router.replace(next); }, [customer, next, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to see your orders and wishlist">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="text-right"><Link href="/forgot-password" className="text-sm text-varkaya-primary hover:underline">Forgot your password?</Link></div>
        <FormError message={error} />
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="text-sm text-center mt-6 text-varkaya-text-light">New here? <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-varkaya-primary underline">Create an account</Link></p>
    </AuthCard>
  );
}
