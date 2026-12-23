"use client";

import { useState } from "react";
import { errorMessage, request } from "@/lib/client-api";

export function NewsletterForm({ placeholder, buttonText }: { placeholder: string; buttonText: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("sending");
    try {
      await request("/api/engagement/newsletter", { method: "POST", body: { email } });
      setStatus("done");
    } catch (err) {
      setError(errorMessage(err));
      setStatus("idle");
    }
  }

  if (status === "done") return <p role="status" className="text-sm text-varkaya-dark">Thank you for signing up.</p>;

  return (
    <form onSubmit={submit} className="max-w-md mx-auto">
      <div className="flex flex-col sm:flex-row gap-2">
        <input type="email" required maxLength={254} autoComplete="email" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={placeholder} className="flex-1 min-w-0 px-4 py-3.5 bg-white text-base sm:text-sm text-varkaya-dark placeholder:text-varkaya-text-light border border-varkaya-dark/20 focus:outline-none focus:border-varkaya-dark" />
        <button type="submit" disabled={status === "sending"} className="btn-primary px-6">{status === "sending" ? "Sending…" : buttonText}</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700 mt-3">{error}</p>}
    </form>
  );
}
