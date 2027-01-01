import type { Metadata } from "next";
import Link from "next/link";
import { Figure } from "@/components/figure";
import { Band } from "@/components/stage";
import { getSite, whatsappUrl } from "@/lib/site";
import { BLOCKS, worn } from "@/lib/standard-clothes";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact us", description: "Questions about an order, sizing or a design? Send us a message." };

export default async function ContactPage() {
  const { contact } = await getSite();
  const whatsapp = whatsappUrl(contact.whatsapp);
  const link = "underline underline-offset-4 break-words";
  const rows = [
    { label: "WhatsApp", value: whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={link}>{contact.whatsapp}</a> },
    { label: "Email", value: contact.email && <a href={`mailto:${contact.email}`} className={link}>{contact.email}</a> },
    { label: "Phone", value: contact.phone && <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={link}>{contact.phone}</a> },
    { label: "Working hours", value: contact.hours },
    { label: "Address", value: contact.address },
  ].filter((r) => r.value);

  return (
    <>
      <Band title="Talk to us" dark from={BLOCKS.bark} to={BLOCKS.clay} max={290} figure={<Figure src={worn("oversized-shirt-brown")} className="right-[-4%] bottom-0 w-[58%] max-w-[300px] lg:max-w-none lg:right-[9%] lg:w-[360px]" />} />
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-11 lg:py-24 grid lg:grid-cols-2 gap-12 lg:gap-24">
        <div>
          <h2 className="display mb-6">Reach us directly</h2>
          <dl>{rows.map((r) => <div key={r.label} className="grid sm:grid-cols-[170px_1fr] gap-x-5 py-4 border-t border-varkaya-dark/25 text-lg"><dt>{r.label}</dt><dd className="font-medium whitespace-pre-line min-w-0">{r.value}</dd></div>)}</dl>
          <p className="mt-6 text-lg">Waiting for an order? <Link href="/track-order" className="underline underline-offset-4">See where it is</Link></p>
        </div>
        <div><h2 className="display mb-6">Write to us</h2><ContactForm /></div>
      </div>
    </>
  );
}
