import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund & Exchange Policy — Easy Returns | Varkaya",
  description: "Varkaya's refund and exchange policy. Easy returns within 7 days for women's formal wear. Learn about custom-size return policies and refund processing.",
};

export default function RefundPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-3 text-center">Refund &amp; Return Policy</h1>
      <p className="text-xs text-varkaya-text-light text-center mb-12">Last updated: December 2026</p>

      <div className="prose prose-sm max-w-none text-varkaya-text space-y-8">
        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Return Window</h2>
          <p className="text-sm leading-relaxed">You may return items within 7 days of delivery. Items must be unused, unwashed, and in their original packaging with all tags attached. Sale items and custom/altered products are final sale and cannot be returned.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">How to Initiate a Return</h2>
          <ol className="text-sm space-y-2 list-decimal pl-5">
            <li>Contact us at <a href="mailto:support@varkaya.com" className="text-varkaya-primary hover:underline">support@varkaya.com</a> with your order number</li>
            <li>Include photos of the item and reason for return</li>
            <li>Wait for return approval and shipping instructions</li>
            <li>Ship the item back using the provided method</li>
          </ol>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Refund Process</h2>
          <p className="text-sm leading-relaxed">Once we receive and inspect the returned item, we will process your refund within 5–7 business days. Refunds will be issued to the original payment method. Shipping costs are non-refundable unless the return is due to our error.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Exchange Policy</h2>
          <p className="text-sm leading-relaxed">We offer free exchanges for different sizes or colours, subject to availability. Exchange requests follow the same 7-day window and condition requirements as returns.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Damaged or Defective Items</h2>
          <p className="text-sm leading-relaxed">If you receive a damaged or defective item, contact us within 48 hours of delivery with photos. We will arrange a free return pickup and send a replacement or full refund at no additional cost.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Contact</h2>
          <p className="text-sm leading-relaxed">For return or refund queries, email <a href="mailto:support@varkaya.com" className="text-varkaya-primary hover:underline">support@varkaya.com</a> or WhatsApp us at +92 300 1234567.</p>
        </section>
      </div>
    </div>
  );
}
