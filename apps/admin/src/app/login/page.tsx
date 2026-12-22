"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Button, ErrorBox, Input } from "@/components/ui";
import { errorText } from "@/lib/api";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorText(err));
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-varkaya-dark">
      <div className="w-full max-w-md">
        <h1 className="font-heading text-4xl font-semibold tracking-[0.14em] text-varkaya-cream text-center mb-8">VARKAYA</h1>
        <form onSubmit={submit} className="bg-white rounded-lg p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-medium text-varkaya-dark">Sign in to the admin panel</h2>
          {error && <ErrorBox message={error} />}
          <Input label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" disabled={loading} className="w-full">{loading ? "Signing in…" : "Sign in"}</Button>
        </form>
      </div>
    </main>
  );
}
