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
      title: { default: seo?.title || "Varkaya — AI-Powered Pakistani Fashion", template: "%s | Varkaya" },
      description: seo?.description || "Discover student-designed Pakistani fashion with AI Virtual Try-On. Shop curated collections, traditional and contemporary styles with JazzCash, EasyPaisa & COD.",
      keywords: ["Pakistani fashion", "AI try-on", "student designers", "online shopping Pakistan", "JazzCash", "EasyPaisa", "traditional clothing", "contemporary fashion"],
      metadataBase: new URL(BASE_URL),
      openGraph: {
        type: "website",
        locale: "en_PK",
        siteName: "Varkaya",
        title: seo?.title || "Varkaya — AI-Powered Pakistani Fashion",
        description: seo?.description || "Student-designed fashion with AI Virtual Try-On",
        url: BASE_URL,
      },
      twitter: { card: "summary_large_image", title: "Varkaya", description: seo?.description || "AI-powered Pakistani fashion" },
      robots: { index: true, follow: true },
      alternates: { canonical: BASE_URL },
    };
  } catch {
    return {
      title: { default: "Varkaya — AI-Powered Pakistani Fashion", template: "%s | Varkaya" },
      description: "Discover student-designed Pakistani fashion with AI Virtual Try-On",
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
    <html lang="en">
      <body className="font-body antialiased" style={{ background: colors.background || "#FFFAF5", color: colors.dark || "#1E0F0A" }}>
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
              <a href="/" className="font-heading text-xl sm:text-2xl font-semibold tracking-[0.14em]" style={{ color: colors.primary || "#7B2332" }}>
                {brandName}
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
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="font-heading text-xl font-semibold tracking-[0.12em] text-varkaya-cream">{brandName}</div>
            <div className="flex gap-4 sm:gap-6 text-xs flex-wrap justify-center">
              <a href="/size-guide" className="text-white/40 hover:text-white/60">Size Guide</a>
              <a href="/privacy" className="text-white/40 hover:text-white/60">Privacy</a>
              <a href="/terms" className="text-white/40 hover:text-white/60">Terms</a>
              <a href="/refund" className="text-white/40 hover:text-white/60">Refunds</a>
              <a href="/contact" className="text-white/40 hover:text-white/60">Contact</a>
              <a href="/faqs" className="text-white/40 hover:text-white/60">FAQs</a>
            </div>
            <div className="text-xs text-white/30">&copy; 2026 {brandName}</div>
          </div>
        </footer>
        </Providers>
      </body>
    </html>
  );
}
