import type { Metadata, Viewport } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AuthProvider } from "@/components/auth-provider";
import { PwaProvider } from "@/components/pwa-provider";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7B2332" };

export const metadata: Metadata = {
  title: "Varkaya Admin",
  description: "Manage the Varkaya shop",
  manifest: "/manifest.json",
  robots: { index: false, follow: false },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Varkaya Admin" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=Inter:wght@400;500;600&display=swap" />
      </head>
      <body className="font-body bg-gray-50 text-gray-900 antialiased">
        <ToastProvider>
          <AuthProvider>
            <PwaProvider>
              <AdminShell>{children}</AdminShell>
            </PwaProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
