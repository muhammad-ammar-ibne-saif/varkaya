"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";

export default function ContactPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  function validate() {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = "Name is required";
    if (!form.email.trim()) errors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = "Enter a valid email";
    if (!form.message.trim()) errors.message = "Message is required";
    else if (form.message.trim().length < 10) errors.message = "Message must be at least 10 characters";
    return errors;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSubmitted(true);
    toast("Message sent! We'll get back to you soon.");
  }

  if (submitted) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-24 text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-50 flex items-center justify-center">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-500"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-3">Thank You!</h1>
        <p className="text-sm text-varkaya-text-light mb-6">Your message has been sent. We&apos;ll respond within 24-48 hours.</p>
        <button onClick={() => { setSubmitted(false); setForm({ name: "", email: "", message: "" }); }} className="text-sm text-varkaya-primary hover:underline">Send another message</button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-3 text-center">Contact Us</h1>
      <p className="text-sm text-varkaya-text-light text-center mb-12">
        Have a question or need help? We&apos;d love to hear from you.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div>
          <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-dark mb-4">Get in Touch</h2>
          <div className="space-y-6 text-sm text-varkaya-text">
            <div>
              <div className="font-medium text-varkaya-dark mb-1">Email</div>
              <a href="mailto:support@varkaya.com" className="text-varkaya-primary hover:underline">support@varkaya.com</a>
            </div>
            <div>
              <div className="font-medium text-varkaya-dark mb-1">WhatsApp</div>
              <p>+92 300 1234567</p>
            </div>
            <div>
              <div className="font-medium text-varkaya-dark mb-1">Working Hours</div>
              <p>Monday – Saturday, 10:00 AM – 7:00 PM (PKT)</p>
            </div>
            <div>
              <div className="font-medium text-varkaya-dark mb-1">Address</div>
              <p>Lahore, Punjab, Pakistan</p>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wider uppercase text-varkaya-dark mb-4">Send a Message</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-varkaya-text-light mb-1">Name</label>
              <input type="text" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setFieldErrors((p) => ({ ...p, name: "" })); }} className={`w-full border rounded px-3 py-2.5 text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.name ? "border-red-300" : "border-gray-200"}`} placeholder="Your name" />
              {fieldErrors.name && <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>}
            </div>
            <div>
              <label className="block text-xs text-varkaya-text-light mb-1">Email</label>
              <input type="email" value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setFieldErrors((p) => ({ ...p, email: "" })); }} className={`w-full border rounded px-3 py-2.5 text-sm focus:outline-none focus:border-varkaya-primary ${fieldErrors.email ? "border-red-300" : "border-gray-200"}`} placeholder="your@email.com" />
              {fieldErrors.email && <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>}
            </div>
            <div>
              <label className="block text-xs text-varkaya-text-light mb-1">Message</label>
              <textarea rows={5} value={form.message} onChange={(e) => { setForm({ ...form, message: e.target.value }); setFieldErrors((p) => ({ ...p, message: "" })); }} className={`w-full border rounded px-3 py-2.5 text-sm focus:outline-none focus:border-varkaya-primary resize-none ${fieldErrors.message ? "border-red-300" : "border-gray-200"}`} placeholder="How can we help?" />
              {fieldErrors.message && <p className="text-xs text-red-500 mt-1">{fieldErrors.message}</p>}
            </div>
            <button type="submit" className="w-full py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 rounded transition-opacity">
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
