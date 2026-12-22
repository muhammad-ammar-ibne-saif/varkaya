"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthCard, FormError } from "@/components/auth-card";
import { Field } from "@/components/field";
import { useAuth } from "@/lib/auth-context";
import { errorMessage } from "@/lib/client-api";
import { isEmail, isPakistaniMobile } from "@/lib/validate";

const EMPTY = { name: "", email: "", phone: "", password: "" };

export function RegisterForm({ next }: { next: string }) {
  const { register, customer } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<typeof EMPTY>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (customer) router.replace(next); }, [customer, next, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!form.name.trim()) found.name = "Please enter your name";
    if (!isEmail(form.email)) found.email = "Please enter a valid email address";
    if (form.phone && !isPakistaniMobile(form.phone)) found.phone = "Please enter a mobile number such as 0300 1234567";
    if (form.password.length < 8) found.password = "Please use at least 8 characters";
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim() || undefined });
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  const field = (name: keyof typeof EMPTY) => ({ value: form[name], error: errors[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value }) });

  return (
    <AuthCard title="Create an account" subtitle="Follow your orders and save the pieces you love">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" autoComplete="name" maxLength={100} {...field("name")} />
        <Field label="Email" type="email" autoComplete="email" maxLength={254} {...field("email")} />
        <Field label="Mobile number (optional)" type="tel" autoComplete="tel" maxLength={20} placeholder="0300 1234567" {...field("phone")} />
        <Field label="Password (at least 8 characters)" type="password" autoComplete="new-password" maxLength={72} {...field("password")} />
        <FormError message={error} />
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="text-sm text-center mt-6 text-varkaya-text-light">Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-varkaya-primary underline">Sign in</Link></p>
    </AuthCard>
  );
}
