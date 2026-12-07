import type { Metadata } from "next";
import { fetchContent } from "@/lib/api";
import { Providers } from "./providers";
import { NavIcons } from "@/components/nav-icons";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await fetchContent<Record<string, unknown>>("/settings");
    const seo = settings.seo as Record<string, string> | undefined;
    return {
      title: seo?.title || "Varkaya — AI-Powered Pakistani Fashion",
      description: seo?.description || "Shop student-designed fashion with AI Virtual Try-On",
    };
  } catch {
    return { title: "Varkaya — AI-Powered Pakistani Fashion" };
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
          <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-10">
              <a href="/" className="font-heading text-2xl font-semibold tracking-[0.14em]" style={{ color: colors.primary || "#7B2332" }}>
                {brandName}
              </a>
              <div className="flex gap-7">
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
          <div className="max-w-7xl mx-auto px-8 py-12 flex justify-between items-center">
            <div className="font-heading text-xl font-semibold tracking-[0.12em] text-varkaya-cream">{brandName}</div>
            <div className="flex gap-6 text-xs">
              <a href="/privacy" className="text-white/40 hover:text-white/60">Privacy</a>
              <a href="/terms" className="text-white/40 hover:text-white/60">Terms</a>
              <a href="/refund" className="text-white/40 hover:text-white/60">Refunds</a>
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
