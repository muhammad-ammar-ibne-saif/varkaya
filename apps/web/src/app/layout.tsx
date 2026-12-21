import type { Metadata } from "next";
import { fetchContent } from "@/lib/api";
import { Providers } from "./providers";
import { NavIcons } from "@/components/nav-icons";
import { MobileMenu } from "@/components/mobile-menu";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    const settings = await fetchContent<Record<string, unknown>>("/settings");
    const seo = settings.seo as Record<string, string> | undefined;
    return {
      title: { default: seo?.title || "Varkaya — Women's Formal & Luxury Fashion Pakistan | Office Wear, Pant Suits & Power Dressing", template: "%s | Varkaya" },
      description: seo?.description || "Pakistan's first AI-powered women's formal fashion brand. Shop luxury pant suits, blazers, office wear, presentation outfits & power dressing. Custom sizing, virtual try-on. Free shipping over Rs. 5,000.",
      keywords: [
        "women formal wear Pakistan", "luxury pant suits women", "office wear Pakistan",
        "women power dressing", "formal blazers women Pakistan", "presentation outfit women",
        "meeting outfit women", "corporate wear Pakistan", "women professional clothing",
        "luxury formal dresses Pakistan", "custom formal suits women", "AI virtual try-on fashion",
        "pant coat women Pakistan", "women tie blazer outfit", "formal kurta women office",
        "Pakistani designer formal wear", "business attire women Lahore", "premium office fashion",
        "women suit tailored Pakistan", "executive wear women", "conference outfit women",
        "formal wear online Pakistan", "luxury women clothing Lahore", "COD formal wear Pakistan",
      ],
      metadataBase: new URL(BASE_URL),
      icons: {
        icon: [
          { url: "/icon.svg", type: "image/svg+xml" },
          { url: "/icon.jpg", type: "image/jpeg", sizes: "any" },
        ],
        apple: [{ url: "/apple-touch-icon.jpg" }],
      },
      openGraph: {
        type: "website",
        locale: "en_PK",
        siteName: "Varkaya",
        title: seo?.title || "Varkaya — Women's Formal & Luxury Fashion Pakistan",
        description: seo?.description || "Pakistan's first AI-powered women's formal fashion brand. Luxury pant suits, blazers, office wear & power dressing with virtual try-on.",
        url: BASE_URL,
        images: [{ url: "/og-image.png", width: 512, height: 512, alt: "Varkaya Logo" }],
      },
      twitter: { card: "summary_large_image", title: "Varkaya — Women's Formal Fashion Pakistan", description: seo?.description || "Luxury formal wear, office outfits & power dressing. AI virtual try-on. Free shipping." },
      robots: { index: true, follow: true },
      alternates: { canonical: BASE_URL },
      verification: { google: seo?.googleVerification as string || undefined },
      other: {
        "geo.region": "PK-PB",
        "geo.placename": "Lahore",
        "geo.position": "31.5204;74.3587",
        "ICBM": "31.5204, 74.3587",
        "content-language": "en-PK",
      },
    };
  } catch {
    return {
      title: { default: "Varkaya — Women's Formal & Luxury Fashion Pakistan", template: "%s | Varkaya" },
      description: "Pakistan's first AI-powered women's formal fashion brand. Luxury pant suits, blazers, office wear & power dressing.",
      icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon.jpg", type: "image/jpeg", sizes: "any" }] },
    };
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings: Record<string, unknown> = {};
  let navItems: { id: string; label: string; href: string }[] = [];
  let announcement: { text: string; link: string | null; visible: boolean; backgroundColor: string; textColor: string } | null = null;

  try {
    [settings, navItems, announcement] = await Promise.all([
      fetchContent<Record<string, unknown>>("/settings"),
      fetchContent<{ id: string; label: string; href: string }[]>("/navigation?location=header"),
      fetchContent<{ text: string; link: string | null; visible: boolean; backgroundColor: string; textColor: string }>("/announcement"),
    ]);
  } catch {}

  const brandName = (settings.brand_name as string) || "VARKAYA";
  const colors = (settings.colors as Record<string, string>) || {};

  return (
    <html lang="en" dir="ltr">
      <body className="font-body antialiased" style={{ background: colors.background || "#FFFAF5", color: colors.dark || "#1E0F0A" }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com"}/#organization`,
              name: "Varkaya",
              url: process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com",
              logo: { "@type": "ImageObject", url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com"}/logo.png` },
              description: "Pakistan's first AI-powered women's formal fashion brand. Luxury pant suits, blazers, office wear & power dressing.",
              address: { "@type": "PostalAddress", addressLocality: "Lahore", addressRegion: "Punjab", addressCountry: "PK" },
              contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: "support@varkaya.com", availableLanguage: ["English", "Urdu"] },
              sameAs: [],
            },
            {
              "@type": "WebSite",
              "@id": `${process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com"}/#website`,
              url: process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com",
              name: "Varkaya",
              publisher: { "@id": `${process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com"}/#organization` },
              potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${process.env.NEXT_PUBLIC_SITE_URL || "https://www.varkaya.com"}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" },
            },
          ],
        }) }} />
        <Providers>
        {/* Announcement Bar */}
        {announcement?.visible && (
          <div
            className="text-center py-2.5 text-xs tracking-wider"
            style={{ background: announcement.backgroundColor, color: announcement.textColor }}
          >
            {announcement.link ? (
              <a href={announcement.link} className="hover:underline">{announcement.text}</a>
            ) : (
              announcement.text
            )}
          </div>
        )}

        {/* Navigation */}
        <nav className="sticky top-0 z-50 border-b border-black/5" style={{ background: `${colors.background || "#FFFAF5"}E6`, backdropFilter: "blur(12px)" }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4 lg:gap-10">
              <MobileMenu navItems={navItems} brandName={brandName} />
              <a href="/" className="flex-shrink-0">
                <img src="/logo.png" alt={brandName} className="h-14 sm:h-16 lg:h-[72px] w-auto" />
              </a>
              <div className="hidden lg:flex gap-7">
                {navItems.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    className="text-xs tracking-wider uppercase hover:opacity-70 transition-opacity"
                    style={{ color: colors.text || "#4A3228" }}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
            <NavIcons />
          </div>
        </nav>

        {children}

        {/* Footer */}
        <footer className="bg-varkaya-dark text-white/80">
          {/* Main Footer Grid */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-6">
              {/* Brand Column */}
              <div className="col-span-2 sm:col-span-2 lg:col-span-1">
                <img src="/logo.png" alt={brandName} className="h-16 w-auto brightness-0 invert mb-3" />
                <p className="text-xs text-white/40 leading-relaxed mb-4">
                  Pakistan&apos;s first AI-powered women&apos;s formal fashion brand. Luxury pant suits, blazers & power dressing with virtual try-on.
                </p>
                <div className="flex gap-3">
                  <a href="#" aria-label="Instagram" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                    <svg className="w-3.5 h-3.5 text-white/70" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                  </a>
                  <a href="#" aria-label="Facebook" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                    <svg className="w-3.5 h-3.5 text-white/70" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  </a>
                  <a href="#" aria-label="WhatsApp" className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                    <svg className="w-3.5 h-3.5 text-white/70" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  </a>
                </div>
              </div>

              {/* Shop Column */}
              <div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">Shop</h3>
                <ul className="space-y-2.5">
                  <li><a href="/products" className="text-xs text-white/50 hover:text-white/80 transition-colors">All Products</a></li>
                  <li><a href="/products?category=women" className="text-xs text-white/50 hover:text-white/80 transition-colors">Women</a></li>
                  <li><a href="/products?category=men" className="text-xs text-white/50 hover:text-white/80 transition-colors">Men</a></li>
                  <li><a href="/products?category=accessories" className="text-xs text-white/50 hover:text-white/80 transition-colors">Accessories</a></li>
                  <li><a href="/products?sort=newest" className="text-xs text-white/50 hover:text-white/80 transition-colors">New Arrivals</a></li>
                  <li><a href="/size-guide" className="text-xs text-white/50 hover:text-white/80 transition-colors">Size Guide</a></li>
                </ul>
              </div>

              {/* Customer Service Column */}
              <div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">Customer Service</h3>
                <ul className="space-y-2.5">
                  <li><a href="/contact" className="text-xs text-white/50 hover:text-white/80 transition-colors">Contact Us</a></li>
                  <li><a href="/faqs" className="text-xs text-white/50 hover:text-white/80 transition-colors">FAQs</a></li>
                  <li><a href="/refund" className="text-xs text-white/50 hover:text-white/80 transition-colors">Returns & Refunds</a></li>
                  <li><a href="/terms" className="text-xs text-white/50 hover:text-white/80 transition-colors">Shipping Policy</a></li>
                  <li><a href="/account" className="text-xs text-white/50 hover:text-white/80 transition-colors">Track Order</a></li>
                </ul>
              </div>

              {/* About Column */}
              <div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">About</h3>
                <ul className="space-y-2.5">
                  <li><a href="/about" className="text-xs text-white/50 hover:text-white/80 transition-colors">Our Story</a></li>
                  <li><a href="/designers" className="text-xs text-white/50 hover:text-white/80 transition-colors">Our Designers</a></li>
                  <li><a href="/privacy" className="text-xs text-white/50 hover:text-white/80 transition-colors">Privacy Policy</a></li>
                  <li><a href="/terms" className="text-xs text-white/50 hover:text-white/80 transition-colors">Terms of Service</a></li>
                </ul>
              </div>

              {/* Payment & Contact Column */}
              <div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">We Accept</h3>
                <div className="flex flex-wrap gap-2 mb-6">
                  <span className="px-2.5 py-1 bg-white/10 rounded text-[10px] text-white/60 font-medium">JazzCash</span>
                  <span className="px-2.5 py-1 bg-white/10 rounded text-[10px] text-white/60 font-medium">EasyPaisa</span>
                  <span className="px-2.5 py-1 bg-white/10 rounded text-[10px] text-white/60 font-medium">COD</span>
                  <span className="px-2.5 py-1 bg-white/10 rounded text-[10px] text-white/60 font-medium">Bank Transfer</span>
                </div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Contact</h3>
                <div className="space-y-1.5">
                  <p className="text-xs text-white/50">support@varkaya.com</p>
                  <p className="text-xs text-white/50">Mon-Sat: 10AM - 7PM PKT</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-3">
              <p className="text-[11px] text-white/30">&copy; 2026 {brandName}. All rights reserved.</p>
              <div className="flex gap-4 text-[11px] text-white/30">
                <a href="/privacy" className="hover:text-white/50 transition-colors">Privacy</a>
                <a href="/terms" className="hover:text-white/50 transition-colors">Terms</a>
                <a href="/refund" className="hover:text-white/50 transition-colors">Refunds</a>
              </div>
              <p className="text-[11px] text-white/20">Designed in Pakistan</p>
            </div>
          </div>
        </footer>
        </Providers>
      </body>
    </html>
  );
}
