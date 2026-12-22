import type { Metadata } from "next";
import { nextPage } from "@/lib/validate";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <RegisterForm next={nextPage([(await searchParams).next].flat()[0])} />;
}
