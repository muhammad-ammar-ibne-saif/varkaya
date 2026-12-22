import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-password-form";

// The address holds a secret token, so it must not be passed on to other sites.
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  return <ResetPasswordForm token={[(await searchParams).token].flat()[0] ?? ""} />;
}
