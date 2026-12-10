import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us",
};

export default function ContactPage() {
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
          <form className="space-y-4">
            <div>
              <label className="block text-xs text-varkaya-text-light mb-1">Name</label>
              <input type="text" className="w-full border border-gray-200 rounded px-3 py-2.5 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="Your name" />
            </div>
            <div>
              <label className="block text-xs text-varkaya-text-light mb-1">Email</label>
              <input type="email" className="w-full border border-gray-200 rounded px-3 py-2.5 text-sm focus:outline-none focus:border-varkaya-primary" placeholder="your@email.com" />
            </div>
            <div>
              <label className="block text-xs text-varkaya-text-light mb-1">Message</label>
              <textarea rows={5} className="w-full border border-gray-200 rounded px-3 py-2.5 text-sm focus:outline-none focus:border-varkaya-primary resize-none" placeholder="How can we help?" />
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
