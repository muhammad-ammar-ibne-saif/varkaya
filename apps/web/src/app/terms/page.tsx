import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Shopping Policies | Varkaya",
  description: "Terms of service for Varkaya's online store. Ordering, custom sizing, shipping, returns & payment policies for women's formal wear in Pakistan.",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-3 text-center">Terms of Service</h1>
      <p className="text-xs text-varkaya-text-light text-center mb-12">Last updated: December 2026</p>

      <div className="prose prose-sm max-w-none text-varkaya-text space-y-8">
        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Acceptance of Terms</h2>
          <p className="text-sm leading-relaxed">By accessing and using Varkaya (varkaya.com), you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please do not use our website.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Products and Pricing</h2>
          <p className="text-sm leading-relaxed">All prices are listed in Pakistani Rupees (PKR) and include applicable taxes unless stated otherwise. We reserve the right to modify prices without prior notice. Product images are for illustration purposes; actual colours may vary slightly due to screen settings.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Orders</h2>
          <p className="text-sm leading-relaxed">Placing an order constitutes an offer to purchase. We reserve the right to accept or decline any order. Order confirmation will be sent via email. We are not liable for delays caused by circumstances beyond our control.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Shipping and Delivery</h2>
          <ul className="text-sm space-y-2 list-disc pl-5">
            <li>Standard delivery: 3–5 business days across Pakistan</li>
            <li>Express delivery: 1–2 business days (where available)</li>
            <li>Free shipping on orders above Rs. 5,000</li>
            <li>Delivery times are estimates and not guaranteed</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Intellectual Property</h2>
          <p className="text-sm leading-relaxed">All content on this website, including designs, text, images, logos, and AI-generated try-on results, is the property of Varkaya and its designers. Unauthorized use, reproduction, or distribution is prohibited.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Limitation of Liability</h2>
          <p className="text-sm leading-relaxed">Varkaya shall not be liable for any indirect, incidental, or consequential damages arising from the use of our website or products. Our total liability shall not exceed the amount paid for the product in question.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Contact</h2>
          <p className="text-sm leading-relaxed">For questions regarding these terms, contact us at <a href="mailto:support@varkaya.com" className="text-varkaya-primary hover:underline">support@varkaya.com</a>.</p>
        </section>
      </div>
    </div>
  );
}
