import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/auth-provider";
import { AdminShell } from "@/components/admin-shell";
import { PwaProvider } from "@/components/pwa-provider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#7B2332",
};

export const metadata: Metadata = {
  title: "Varkaya Admin · CMS",
  description: "Content management system for Varkaya e-commerce platform",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Varkaya Admin",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className="font-body bg-gray-50 text-gray-900 antialiased">
        <AuthProvider>
          <PwaProvider>
            <AdminShell>{children}</AdminShell>
          </PwaProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
