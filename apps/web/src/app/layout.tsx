import { Facebook, Instagram, Mail, MessageCircle, Music2, Phone, Youtube } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { BrokenImages } from "@/components/broken-images";
import { MegaMenu, MenuGroup } from "@/components/mega-menu";
import { MobileMenu } from "@/components/mobile-menu";
import { NavIcons } from "@/components/nav-icons";
import { PaymentIcons } from "@/components/payment-icons";
import { fetchContent, orElse } from "@/lib/api";
import { absoluteUrl, imageUrl, jsonLd, safeHref, SITE_URL } from "@/lib/format";
import { fontUrl, getAiSettings, getNavigation, getSite, rgb, whatsappUrl } from "@/lib/site";
import type { Category, Collection, NavItem } from "@/lib/types";
import "./globals.css";
import { Providers } from "./providers";

const DEFAULT_TITLE = "Women's Formal & Luxury Fashion in Pakistan";
const DEFAULT_DESCRIPTION = "Shop women's formal wear in Pakistan: tailored suits, blazers and office wear with custom sizing and AI virtual try-on.";

export async function generateMetadata(): Promise<Metadata> {
  const { brandName, seo } = await getSite();
  const title = seo.title || `${brandName} — ${DEFAULT_TITLE}`;
  const description = seo.description || DEFAULT_DESCRIPTION;
  const image = absoluteUrl(imageUrl(seo.ogImage)) || "/og-image.png";
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${brandName}` },
    description,
    keywords: seo.keywords || "women formal wear Pakistan, pant suits women, blazers women Pakistan, office wear, custom size formal wear, AI virtual try-on",
    icons: { icon: [{ url: "/icon-rounded.png", type: "image/png", sizes: "512x512" }], apple: [{ url: "/icon-rounded.png" }] },
    openGraph: { type: "website", locale: "en_PK", siteName: brandName, title, description, images: [{ url: image }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    // "./" stands for the page being shown, so every page names itself as the original.
    alternates: { canonical: "./" },
    verification: { google: seo.googleVerification || undefined },
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getSite()).colors.background };
}

interface Announcement { text: string; link: string | null; backgroundColor: string; textColor: string }

const FOOTER_COLUMNS: MenuGroup[] = [
  { title: "Shop", items: [
    { label: "All products", href: "/products" },
    { label: "New arrivals", href: "/products?sort=newest" },
    { label: "Collections", href: "/collections" },
    { label: "Size guide", href: "/size-guide" },
  ] },
  { title: "Customer service", items: [
    { label: "Contact us", href: "/contact" },
    { label: "Track order", href: "/track-order" },
    { label: "Shipping policy", href: "/shipping" },
    { label: "Returns and refunds", href: "/refund" },
    { label: "FAQs", href: "/faqs" },
  ] },
  { title: "About", items: [
    { label: "Our story", href: "/about" },
    { label: "Our designers", href: "/designers" },
    { label: "Privacy policy", href: "/privacy" },
    { label: "Terms of service", href: "/terms" },
  ] },
];

// Try-on is part of every product page now. Menus saved earlier may still list its old page.
const withoutOldPage = (items: NavItem[]) => items.filter((i) => i.href !== "/ai-try-on").map((i) => ({ ...i, children: i.children.filter((c) => c.href !== "/ai-try-on") }));
const links = (items: { label: string; href: string }[]) => items.map((i) => ({ label: i.label, href: safeHref(i.href) }));

function footerColumns(items: NavItem[]): MenuGroup[] {
  if (items.length === 0) return FOOTER_COLUMNS;
  const single = items.filter((i) => i.children.length === 0);
  return [
    ...items.filter((i) => i.children.length > 0).map((i) => ({ title: i.label, items: links(i.children) })),
    ...(single.length ? [{ title: "Explore", items: links(single) }] : []),
  ];
}

/** Sub-links from the admin panel win. The shop link otherwise lists the real categories and collections. */
function menuGroups(item: NavItem, categories: Category[], collections: Collection[]): MenuGroup[] {
  if (item.children.length > 0) return [{ title: "", items: links(item.children) }];
  if (item.href !== "/products") return [];
  const filled = <T extends { _count: { products: number } }>(list: T[]) => list.filter((c) => c._count.products > 0).slice(0, 8);
  return [
    { title: "Categories", items: filled(categories).map((c) => ({ label: c.name, href: `/products?category=${c.slug}` })) },
    { title: "Collections", items: filled(collections).map((c) => ({ label: c.name, href: `/collections/${c.slug}` })) },
    { title: "Discover", items: [
      { label: "New arrivals", href: "/products?sort=newest" },
      { label: "Best sellers", href: "/products?sort=popular" },
      { label: "On sale", href: "/products?sale=true" },
      { label: "Designers", href: "/designers" },
    ] },
  ].filter((g) => g.items.length > 0);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [site, savedHeader, savedMobile, savedFooter, ai, announcement, categories, collections, payments] = await Promise.all([
    getSite(), getNavigation("header"), getNavigation("mobile"), getNavigation("footer"), getAiSettings(),
    orElse(fetchContent<Announcement | null>("/announcement"), null),
    orElse(fetchContent<Category[]>("/categories"), []),
    orElse(fetchContent<Collection[]>("/collections"), []),
    orElse(fetchContent<{ method: string; label: string }[]>("/payment-methods"), []),
  ]);

  const [header, mobile, footer] = [savedHeader, savedMobile, savedFooter].map(withoutOldPage);
  const toMenu = (items: NavItem[]) => items.map((i) => ({ label: i.label, href: safeHref(i.href), groups: menuGroups(i, categories, collections) }));
  const headerItems = toMenu(header.length ? header : [{ id: "shop", label: "Shop", href: "/products", parentId: null, children: [] }]);
  const mobileItems = mobile.length ? toMenu(mobile) : headerItems;
  const { brandName, contact, colors, fonts } = site;
  const logo = imageUrl(site.logoUrl);
  const cards = site.showCardLogos ? [{ method: "visa", label: "Visa" }, { method: "mastercard", label: "Mastercard" }] : [];
  const searches = ai.searchTags.length ? ai.searchTags : collections.filter((c) => c._count.products > 0).map((c) => c.name).slice(0, 8);
  const whatsapp = whatsappUrl(contact.whatsapp);
  const social = [
    { label: "Instagram", url: site.social.instagram, icon: Instagram },
    { label: "Facebook", url: site.social.facebook, icon: Facebook },
    { label: "TikTok", url: site.social.tiktok, icon: Music2 },
    { label: "YouTube", url: site.social.youtube, icon: Youtube },
    { label: "WhatsApp", url: whatsapp ?? "", icon: MessageCircle },
  ].filter((s) => /^https?:\/\//.test(s.url));

  const theme = {
    ...Object.fromEntries(Object.entries(colors).map(([name, hex]) => [`--vk-${name}`, rgb(hex)])),
    "--vk-font-heading": `"${fonts.heading}"`,
    "--vk-font-body": `"${fonts.body}"`,
  } as React.CSSProperties;

  const organization = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: brandName, url: SITE_URL, logo: absoluteUrl(logo),
        ...(contact.email && { contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: contact.email, availableLanguage: ["English", "Urdu"] } }),
        sameAs: social.filter((s) => s.label !== "WhatsApp").map((s) => s.url),
      },
      {
        "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: brandName, publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" },
      },
    ],
  };

  return (
    <html lang="en" style={theme}>
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {[...new Set([fonts.heading, fonts.body])].map((font) => <link key={font} rel="stylesheet" href={fontUrl(font)} />)}
      </head>
      <body className="font-body antialiased bg-varkaya-cream text-varkaya-dark min-h-screen flex flex-col">
        <BrokenImages />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organization)} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:text-sm">Skip to content</a>
        <Providers>
          {announcement?.text && (
            <div className="text-center px-4 py-2.5 text-xs tracking-wide" style={{ background: announcement.backgroundColor, color: announcement.textColor }}>
              {announcement.link ? <Link href={safeHref(announcement.link)} className="hover:underline">{announcement.text}</Link> : announcement.text}
            </div>
          )}

          <header className="sticky top-0 z-50 border-b border-black/5 bg-varkaya-cream/95 backdrop-blur">
            <div className="relative max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3 lg:gap-10">
                <MobileMenu items={mobileItems} logo={<img src={logo} alt={brandName} className="h-7 w-auto max-w-[180px] object-contain" />} />
                <Link href="/" className="flex-shrink-0"><img src={logo} alt={brandName} className="h-7 sm:h-8 lg:h-9 w-auto max-w-[180px] object-contain" /></Link>
                <nav aria-label="Main" className="hidden lg:flex items-center gap-7">
                  {headerItems.map((item) => <MegaMenu key={item.label + item.href} {...item} />)}
                </nav>
              </div>
              <NavIcons searchTags={searches} />
            </div>
          </header>

          <main id="main" className="flex-1">{children}</main>

          <footer className="bg-varkaya-dark text-white/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14 grid grid-cols-2 lg:grid-cols-5 gap-8">
              <div className="col-span-2 lg:col-span-1">
                <img src={logo} alt={brandName} className="h-8 w-auto max-w-[180px] object-contain brightness-0 invert mb-4" />
                {site.footer.about && <p className="text-xs leading-relaxed mb-4">{site.footer.about}</p>}
                <div className="flex gap-2">
                  {social.map(({ label, url, icon: Icon }) => (
                    <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"><Icon size={16} /></a>
                  ))}
                </div>
              </div>

              {footerColumns(footer).map((column) => (
                <div key={column.title}>
                  <h2 className="text-sm font-semibold text-white mb-4">{column.title}</h2>
                  <ul className="space-y-2.5">
                    {column.items.map((item) => <li key={item.label + item.href}><Link href={item.href} className="text-sm hover:text-white transition-colors">{item.label}</Link></li>)}
                  </ul>
                </div>
              ))}

              <div>
                {(contact.email || contact.phone || contact.hours) && (
                  <>
                    <h2 className="text-sm font-semibold text-white mb-4">Contact</h2>
                    <div className="space-y-2.5 text-sm mb-6">
                      {contact.email && <a href={`mailto:${contact.email}`} className="flex items-center gap-2 hover:text-white break-all"><Mail size={14} className="flex-shrink-0" />{contact.email}</a>}
                      {contact.phone && <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:text-white"><Phone size={14} className="flex-shrink-0" />{contact.phone}</a>}
                      {contact.hours && <p className="text-xs">{contact.hours}</p>}
                    </div>
                  </>
                )}
                {payments.length > 0 && (
                  <>
                    <h2 className="text-sm font-semibold text-white mb-3">We accept</h2>
                    <PaymentIcons methods={[...payments, ...cards]} />
                  </>
                )}
              </div>
            </div>
            <div className="border-t border-white/10">
              <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs">
                <p>&copy; {new Date().getFullYear()} {brandName}. All rights reserved.</p>
                {site.footer.note && <p>{site.footer.note}</p>}
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
