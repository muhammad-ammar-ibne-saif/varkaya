"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Lost } from "@/components/lost";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <Lost title="This page could not be loaded" text="Please try again in a moment. Your cart is safe."><button type="button" onClick={reset} className="btn-primary">Try again</button><Link href="/" className="btn-outline">Home page</Link></Lost>;
}
