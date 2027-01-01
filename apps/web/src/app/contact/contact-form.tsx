"use client";

import { useState } from "react";
import { Field } from "@/components/field";
import { errorMessage, request } from "@/lib/client-api";
import { isEmail } from "@/lib/validate";

const EMPTY = { name: "", email: "", message: "" };

export function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!form.name.trim()) found.name = "Please enter your name";
    if (!isEmail(form.email)) found.email = "Please enter a valid email address";
    if (form.message.trim().length < 10) found.message = "Please write at least 10 characters";
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setStatus("sending");
    try {
      await request("/api/engagement/contact", { method: "POST", body: { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() } });
      setForm(EMPTY);
      setStatus("sent");
    } catch (err) {
      setError(errorMessage(err));
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="bg-block-sky p-7 self-start">
        <h2 className="text-[28px] font-medium tracking-[-0.03em] mb-2">Thank you</h2>
        <p className="text-lg mb-4">We received your message and will answer by email.</p>
        <button onClick={() => setStatus("idle")} className="min-h-11 underline underline-offset-4">Send another message</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-[18px]">
      <Field label="Name" autoComplete="name" maxLength={100} value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <Field label="Email" type="email" autoComplete="email" maxLength={254} value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <div>
        <label htmlFor="message" className="field-label">Message</label>
        <textarea id="message" rows={6} maxLength={1800} aria-invalid={!!errors.message} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="field resize-y" />
        {errors.message && <p className="text-red-700 mt-1.5">{errors.message}</p>}
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button type="submit" disabled={status === "sending"} className="btn-primary w-full">{status === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
