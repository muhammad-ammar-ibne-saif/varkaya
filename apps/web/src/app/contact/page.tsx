import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { getSite, whatsappUrl } from "@/lib/site";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact us", description: "Questions about an order, sizing or a design? Send us a message." };

export default async function ContactPage() {
  const { contact } = await getSite();
  const whatsapp = whatsappUrl(contact.whatsapp);
  const link = "text-varkaya-primary hover:underline break-all";
  const rows = [
    { label: "Email", value: contact.email && <a href={`mailto:${contact.email}`} className={link}>{contact.email}</a> },
    { label: "Phone", value: contact.phone && <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={link}>{contact.phone}</a> },
    { label: "WhatsApp", value: whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={link}>{contact.whatsapp}</a> },
    { label: "Working hours", value: contact.hours },
    { label: "Address", value: contact.address },
  ].filter((r) => r.value);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <PageHeader title="Contact us" subtitle="Questions about an order, sizing or a design? We are happy to help." />
      <div className="grid md:grid-cols-2 gap-12">
        <dl className="space-y-6 text-sm">
          {rows.map((r) => <div key={r.label}><dt className="font-semibold mb-1">{r.label}</dt><dd className="text-varkaya-text whitespace-pre-line">{r.value}</dd></div>)}
        </dl>
        <ContactForm />
      </div>
    </div>
  );
}
