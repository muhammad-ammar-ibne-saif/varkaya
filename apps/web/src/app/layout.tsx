import { Facebook, Instagram, Mail, MessageCircle, Music2, Phone, Youtube } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { BrokenImages } from "@/components/broken-images";
import { HeaderShell } from "@/components/header-shell";
import { MegaMenu, MenuGroup } from "@/components/mega-menu";
import { MobileMenu } from "@/components/mobile-menu";
import { NavIcons } from "@/components/nav-icons";
import { PaymentIcons } from "@/components/payment-icons";
import { SearchBar } from "@/components/search-bar";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { fetchContent, orElse } from "@/lib/api";
import { categoryTree, CategoryNode, getCategories, getCollections, shownCollections } from "@/lib/catalog";
import { absoluteUrl, imageUrl, jsonLd, safeHref, SITE_URL } from "@/lib/format";
import { fontUrl, getAiSettings, getNavigation, getSite, rgb, whatsappUrl } from "@/lib/site";
import type { NavItem } from "@/lib/types";
import "./globals.css";
import { Providers } from "./providers";

const DEFAULT_TITLE = "Formal Shirts and Trousers for Women";
const DEFAULT_DESCRIPTION = "Formal shirts and trousers for women, made when you order and delivered across Pakistan.";

export async function generateMetadata(): Promise<Metadata> {
  const { brandName, seo } = await getSite();
  const title = seo.title || `${brandName} — ${DEFAULT_TITLE}`;
  const description = seo.description || DEFAULT_DESCRIPTION;
  const image = absoluteUrl(imageUrl(seo.ogImage)) || "/og-image.png";
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${brandName}` },
    description,
    keywords: seo.keywords || "formal shirts for women, formal trousers for women, office wear women Pakistan, wide-leg trousers, straight trousers, made to order shirts",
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

const HELP: MenuGroup = { title: "Help", items: [
  { label: "Contact", href: "/contact" },
  { label: "Size guide", href: "/size-guide" },
  { label: "Shipping", href: "/shipping" },
  { label: "Returns and exchanges", href: "/refund" },
  { label: "Custom orders", href: "/custom-order-policy" },
  { label: "FAQs", href: "/faqs" },
  { label: "Track order", href: "/track-order" },
] };
const BRAND: MenuGroup = { title: "Varkaya", items: [
  { label: "Our story", href: "/about" },
  { label: "Made to measure", href: "/custom-tailoring" },
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
] };
/** Used until the admin panel has a menu of its own. */
const DEFAULT_MENU: NavItem[] = [
  { label: "Shop", href: "/products" }, { label: "Collections", href: "/collections" }, { label: "Outfits", href: "/#outfits" }, { label: "Fitting room", href: "/fitting-room" }, { label: "Our story", href: "/about" },
].map((i) => ({ ...i, id: i.label, parentId: null, children: [] }));

// Try-on is part of every product page now. Menus saved earlier may still list its old page.
const withoutOldPage = (items: NavItem[]) => items.filter((i) => i.href !== "/ai-try-on").map((i) => ({ ...i, children: i.children.filter((c) => c.href !== "/ai-try-on") }));
const links = (items: { label: string; href: string }[]) => items.map((i) => ({ label: i.label, href: safeHref(i.href) }));

function footerColumns(items: NavItem[]): MenuGroup[] {
  if (items.length === 0) {
    return [{ title: "Shop", items: [{ label: "Shop all", href: "/products" }, { label: "Shirts", href: "/products?category=shirts" }, { label: "Trousers", href: "/products?category=bottoms" }, { label: "Outfits", href: "/#outfits" }, { label: "Fitting room", href: "/fitting-room" }] }, HELP, BRAND];
  }
  const single = items.filter((i) => i.children.length === 0);
  return [
    ...items.filter((i) => i.children.length > 0).map((i) => ({ title: i.label, items: links(i.children) })),
    ...(single.length ? [{ title: "Explore", items: links(single) }] : []),
  ];
}

/** Sub-links from the admin panel win. The link to all products otherwise lists the real categories. */
function menuGroups(item: NavItem, tree: CategoryNode[]): MenuGroup[] {
  if (item.children.length > 0) return [{ title: "", items: links(item.children) }];
  if (item.href !== "/products") return [];
  return [
    ...tree.map((c) => ({ title: c.name, href: `/products?category=${c.slug}`, items: c.subs.map((s) => ({ label: s.name, href: `/products?category=${s.slug}` })) })),
    { title: "Services", items: [{ label: "Custom tailoring", href: "/custom-tailoring" }, { label: "Size guide", href: "/size-guide" }, { label: "Shop all", href: "/products" }] },
  ];
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [site, savedHeader, savedMobile, savedFooter, ai, announcement, categories, collections, payments] = await Promise.all([
    getSite(), getNavigation("header"), getNavigation("mobile"), getNavigation("footer"), getAiSettings(),
    orElse(fetchContent<Announcement | null>("/announcement"), null),
    getCategories(), getCollections(),
    orElse(fetchContent<{ method: string; label: string }[]>("/payment-methods"), []),
  ]);

  const tree = categoryTree(categories);
  const [header, mobile, footer] = [savedHeader, savedMobile, savedFooter].map(withoutOldPage);
  const toMenu = (items: NavItem[]) => items.map((i) => ({ label: i.label, href: safeHref(i.href), groups: menuGroups(i, tree) }));
  // The standard menu is short, so it opens no lists. A menu from the admin panel can have them.
  const headerItems = header.length ? toMenu(header) : DEFAULT_MENU.map((i) => ({ label: i.label, href: i.href, groups: [] }));
  const mobileItems = mobile.length ? toMenu(mobile) : headerItems;
  const { brandName, contact, colors, fonts } = site;
  const logo = imageUrl(site.logoUrl);
  // The standard logo also comes in a size that stays sharp across the whole page.
  const largeLogo = site.logoUrl === "/logo.png" ? "/logo-large.png" : null;
  const cards = site.showCardLogos ? [{ method: "visa", label: "Visa" }, { method: "mastercard", label: "Mastercard" }] : [];
  const searches = ai.searchTags.length ? ai.searchTags : shownCollections(collections).map((c) => c.name).slice(0, 8);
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

          <HeaderShell>
            <div className="relative h-[60px] lg:h-full max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              <div className="flex items-center">
                <MobileMenu items={mobileItems} />
                <nav aria-label="Main" className="hidden lg:flex items-center gap-4 xl:gap-7 text-[15px] xl:text-base">
                  {headerItems.map((item) => <MegaMenu key={item.label + item.href} {...item} />)}
                </nav>
              </div>
              <Link href="/"><img data-logo src={logo} alt={brandName} className="h-7 lg:h-9 w-auto max-w-[45vw] sm:max-w-[200px] object-contain" /></Link>
              <NavIcons searchTags={searches} />
            </div>
            <div className="lg:hidden px-3 sm:px-8"><SearchBar tags={searches} /></div>
          </HeaderShell>

          <main id="main" className="flex-1">{children}</main>

          {whatsapp && <WhatsAppButton url={whatsapp} />}

          <footer className="bg-varkaya-dark text-white/80">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-12 lg:pt-20 pb-10 grid grid-cols-2 lg:grid-cols-6 gap-x-6 gap-y-12">
              <div className="col-span-2">
                <p className="font-heading text-3xl lg:text-4xl leading-[1.15] text-white max-w-sm text-balance mb-7">Not sure about a size or a fabric? Ask us before you order.</p>
                <a href={whatsapp ?? "/contact"} {...(whatsapp && { target: "_blank", rel: "noopener noreferrer" })} className="inline-flex items-center px-7 py-3.5 bg-white text-varkaya-primary font-medium hover:opacity-85">{whatsapp ? "Message us on WhatsApp" : "Contact us"}</a>
                {site.footer.about && <p className="text-sm leading-relaxed max-w-xs mt-8">{site.footer.about}</p>}
              </div>

              {footerColumns(footer).map((column) => (
                <div key={column.title}>
                  <h2 className="font-medium text-white mb-3">{column.title}</h2>
                  <ul className="space-y-1">
                    {column.items.map((item) => <li key={item.label + item.href}><Link href={item.href} className="inline-block py-1 hover:text-white transition-colors">{item.label}</Link></li>)}
                  </ul>
                </div>
              ))}

              <div className="col-span-2 sm:col-span-1">
                <h2 className="font-medium text-white mb-3">Connect</h2>
                <ul className="space-y-2.5">
                  {social.map(({ label, url, icon: Icon }) => <li key={label}><a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white"><Icon size={14} strokeWidth={1.5} className="flex-shrink-0" />{label}</a></li>)}
                  {contact.email && <li><a href={`mailto:${contact.email}`} className="flex items-start gap-2 hover:text-white [overflow-wrap:anywhere]"><Mail size={14} strokeWidth={1.5} className="flex-shrink-0 mt-1" />{contact.email}</a></li>}
                  {contact.phone && <li><a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:text-white"><Phone size={14} strokeWidth={1.5} className="flex-shrink-0" />{contact.phone}</a></li>}
                  {contact.hours && <li className="text-xs leading-relaxed">{contact.hours}</li>}
                </ul>
              </div>
            </div>
            {payments.length > 0 && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-10">
                <h2 className="font-medium text-white mb-3">Pay with</h2>
                <PaymentIcons methods={[...payments, ...cards]} />
              </div>
            )}
            {largeLogo && <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-10"><img src={largeLogo} alt="" loading="lazy" width={2000} height={354} className="w-full h-auto" /></div>}
            <div className="border-t border-white/15">
              <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-5 flex flex-col sm:flex-row justify-between items-center gap-2 text-sm">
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
