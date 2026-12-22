"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthCard, FormError } from "@/components/auth-card";
import { Field } from "@/components/field";
import { errorMessage, request } from "@/lib/client-api";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      setMessage((await request<{ message: string }>("/api/customer/forgot-password", { method: "POST", body: { email } })).message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter your email address and we send you a link to choose a new one">
      {message ? <p role="status" className="bg-varkaya-green/10 p-4 text-sm">{message} The link works for one hour. Please also check your spam folder.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <FormError message={error} />
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "Sending…" : "Send link"}</button>
        </form>
      )}
      <p className="text-sm text-center mt-6"><Link href="/login" className="text-varkaya-primary underline">Back to sign in</Link></p>
    </AuthCard>
  );
}
