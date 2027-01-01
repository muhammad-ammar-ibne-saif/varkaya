"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthCard, FormError } from "@/components/auth-card";
import { Field } from "@/components/field";
import { errorMessage, request } from "@/lib/client-api";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Please use at least 8 characters");
    setError("");
    setStatus("saving");
    try {
      await request("/api/customer/reset-password", { method: "POST", body: { token, password } });
      setStatus("done");
    } catch (err) {
      setError(errorMessage(err));
      setStatus("idle");
    }
  }

  if (!token) return <AuthCard title="This link is not complete" subtitle="Please open the link from your email again, or request a new one."><Link href="/forgot-password" className="btn-primary w-full">Request a new link</Link></AuthCard>;
  if (status === "done") return <AuthCard title="Password changed" subtitle="You can now sign in with your new password."><Link href="/login" className="btn-primary w-full">Sign in</Link></AuthCard>;

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={submit} className="space-y-[18px]">
        <Field label="New password (at least 8 characters)" type="password" autoComplete="new-password" maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <FormError message={error} />
        <button type="submit" disabled={status === "saving"} className="btn-primary w-full">{status === "saving" ? "Saving…" : "Save password"}</button>
      </form>
    </AuthCard>
  );
}
