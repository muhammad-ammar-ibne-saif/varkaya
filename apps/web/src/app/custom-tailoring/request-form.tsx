"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Field } from "@/components/field";
import { errorMessage, request } from "@/lib/client-api";
import { BODY, Measurements, readMeasurements, saveMeasurements } from "@/lib/size-advice";
import { isEmail, isPakistaniMobile } from "@/lib/validate";

const PIECES = ["Coat", "Blazer", "Trousers", "Skirt", "Something else"];
const EMPTY = { piece: PIECES[0], fabric: "", color: "", details: "", name: "", email: "", phone: "" };

/** Sends the request as a message to the shop. Nothing is ordered or paid here. */
export function RequestForm() {
  const [form, setForm] = useState(EMPTY);
  const [body, setBody] = useState<Measurements>({});
  const [helpMeasuring, setHelpMeasuring] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof EMPTY | "body", string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    setBody(readMeasurements());
    // The product page passes on which piece the customer was looking at.
    const piece = new URLSearchParams(location.search).get("piece")?.slice(0, 100);
    if (piece) setForm((f) => ({ ...f, piece }));
  }, []);

  const field = (name: keyof typeof EMPTY) => ({ value: form[name], error: errors[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setForm({ ...form, [name]: e.target.value }); setErrors({ ...errors, [name]: undefined }); } });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!form.name.trim()) found.name = "Please enter your name";
    if (!isEmail(form.email)) found.email = "Please enter a valid email address";
    if (!isPakistaniMobile(form.phone)) found.phone = "Please enter a mobile number such as 0300 1234567";
    const given = BODY.filter((b) => Number(body[b]) >= 5 && Number(body[b]) <= 100);
    if (!helpMeasuring && given.length < 3) found.body = "Please enter at least three measurements, or tell us that you need help.";
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setStatus("sending");
    const message = [
      "CUSTOM TAILORING REQUEST", `Piece: ${form.piece}`, `Fabric: ${form.fabric.trim() || "please advise"}`, `Colour: ${form.color.trim() || "please advise"}`,
      `Measurements (inches): ${helpMeasuring ? "needs help with measuring" : given.map((b) => `${b} ${Number(body[b])}`).join(", ")}`,
      `Phone: ${form.phone.trim()}`, form.details.trim() && `Wishes: ${form.details.trim()}`,
    ].filter(Boolean).join("\n");
    try {
      saveMeasurements(body);
      await request("/api/engagement/contact", { method: "POST", body: { name: form.name.trim(), email: form.email.trim(), message: message.slice(0, 1800) } });
      setStatus("sent");
    } catch (err) {
      setError(errorMessage(err));
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="py-10 text-center">
        <h3 className="font-heading text-3xl font-normal mb-3">We have your request</h3>
        <p className="text-varkaya-text max-w-md mx-auto">We will look at it and send you a quotation with the price and the time it takes. There is nothing to pay until you approve it.</p>
        <button onClick={() => { setForm({ ...EMPTY, name: form.name, email: form.email, phone: form.phone }); setStatus("idle"); }} className="text-link mt-8">Send another request</button>
      </div>
    );
  }

  const pieces = PIECES.includes(form.piece) ? PIECES : [form.piece, ...PIECES];
  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <fieldset className="grid sm:grid-cols-3 gap-4">
        <legend className="text-sm font-medium text-varkaya-dark mb-3">1. Your piece</legend>
        <div><label htmlFor="piece" className="field-label">Piece</label><select id="piece" value={form.piece} onChange={(e) => setForm({ ...form, piece: e.target.value })} className="field">{pieces.map((p) => <option key={p}>{p}</option>)}</select></div>
        <Field label="Fabric (optional)" maxLength={100} placeholder="Wool blend" {...field("fabric")} />
        <Field label="Colour (optional)" maxLength={60} placeholder="Charcoal" {...field("color")} />
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-varkaya-dark mb-1">2. Your measurements in inches</legend>
        <p className="text-sm text-varkaya-text-light mb-3">The <Link href="/size-guide" className="underline">size guide</Link> explains how to measure.</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {BODY.map((b) => <label key={b} className="text-xs text-varkaya-text">{b}<input type="number" inputMode="decimal" min={5} max={100} step={0.5} disabled={helpMeasuring} value={body[b] ?? ""} onChange={(e) => { setBody({ ...body, [b]: e.target.value }); setErrors({ ...errors, body: undefined }); }} className="field mt-1 px-3 py-2.5 text-base sm:text-sm disabled:opacity-40" /></label>)}
        </div>
        {errors.body && <p role="alert" className="text-xs text-red-700 mt-2">{errors.body}</p>}
        <label className="flex items-center gap-2 mt-4 text-sm"><input type="checkbox" checked={helpMeasuring} onChange={(e) => setHelpMeasuring(e.target.checked)} className="accent-varkaya-primary w-4 h-4" />I would like help with measuring</label>
      </fieldset>
      <fieldset className="grid sm:grid-cols-3 gap-4">
        <legend className="text-sm font-medium text-varkaya-dark mb-3">3. About you</legend>
        <Field label="Name" autoComplete="name" maxLength={100} {...field("name")} />
        <Field label="Email" type="email" autoComplete="email" maxLength={254} {...field("email")} />
        <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={20} placeholder="0300 1234567" {...field("phone")} />
        <div className="sm:col-span-3"><label htmlFor="details" className="field-label">Anything else we should know (optional)</label><textarea id="details" rows={4} maxLength={1000} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} className="field resize-y" /></div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div>
        <button type="submit" disabled={status === "sending"} className="btn-primary">{status === "sending" ? "Sending…" : "Ask for a quotation"}</button>
        <p className="text-xs text-varkaya-text-light mt-3">We use your measurements only for this request. See our <Link href="/privacy" className="underline">privacy policy</Link> and <Link href="/custom-order-policy" className="underline">custom order policy</Link>.</p>
      </div>
    </form>
  );
}
