import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Your Data Protection | Varkaya",
  description: "Varkaya's privacy policy. Learn how we protect your data, handle AI try-on photos (never saved), and ensure secure online shopping for women's formal wear in Pakistan.",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
      <h1 className="font-heading text-3xl font-light text-varkaya-dark mb-3 text-center">Privacy Policy</h1>
      <p className="text-xs text-varkaya-text-light text-center mb-12">Last updated: December 2026</p>

      <div className="prose prose-sm max-w-none text-varkaya-text space-y-8">
        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Information We Collect</h2>
          <p className="text-sm leading-relaxed">When you use Varkaya, we collect information you provide directly: your name, email address, phone number, shipping address, and payment details when placing an order. We also collect usage data such as pages visited, products viewed, and device information to improve your shopping experience.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">How We Use Your Information</h2>
          <ul className="text-sm space-y-2 list-disc pl-5">
            <li>Process and fulfil your orders</li>
            <li>Send order confirmations and shipping updates</li>
            <li>Provide customer support</li>
            <li>Improve our website and services</li>
            <li>Send promotional communications (with your consent)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">AI Try-On Data</h2>
          <p className="text-sm leading-relaxed">Photos uploaded for our AI Virtual Try-On feature are processed in real-time and are not stored permanently on our servers. Images are automatically deleted after processing is complete.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Data Protection</h2>
          <p className="text-sm leading-relaxed">We implement industry-standard security measures to protect your personal information. All transactions are encrypted using SSL technology. We do not sell, trade, or share your personal information with third parties except as necessary to fulfil your orders.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Cookies</h2>
          <p className="text-sm leading-relaxed">We use cookies and similar technologies to enhance your browsing experience, analyse site traffic, and personalise content. You can control cookie preferences through your browser settings.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-varkaya-dark mb-3">Contact</h2>
          <p className="text-sm leading-relaxed">For questions about this privacy policy, please contact us at <a href="mailto:support@varkaya.com" className="text-varkaya-primary hover:underline">support@varkaya.com</a>.</p>
        </section>
      </div>
    </div>
  );
}
