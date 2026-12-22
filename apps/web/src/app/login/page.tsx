import type { Metadata } from "next";
import { nextPage } from "@/lib/validate";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <LoginForm next={nextPage([(await searchParams).next].flat()[0])} />;
}
