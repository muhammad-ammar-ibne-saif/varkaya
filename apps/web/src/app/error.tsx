"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="px-4 py-24 text-center">
      <h1 className="font-heading text-4xl font-light mb-4">This page could not be loaded</h1>
      <p className="text-sm text-varkaya-text-light mb-8">Please try again in a moment. Your cart is safe.</p>
      <div className="flex gap-3 justify-center flex-wrap"><button onClick={reset} className="btn-primary">Try again</button><Link href="/" className="btn-outline">Home page</Link></div>
    </div>
  );
}
