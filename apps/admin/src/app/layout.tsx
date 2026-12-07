import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth-provider";
import { AdminShell } from "@/components/admin-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Varkaya Admin · CMS",
  description: "Content management system for Varkaya e-commerce platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body bg-gray-50 text-gray-900 antialiased">
        <AuthProvider>
          <AdminShell>{children}</AdminShell>
        </AuthProvider>
      </body>
    </html>
  );
}
