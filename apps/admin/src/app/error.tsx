"use client";

import { useEffect } from "react";
import { Button, Page } from "@/components/ui";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <Page title="This page could not be shown" subtitle="Your saved data is safe."><Button onClick={reset}>Try again</Button></Page>;
}
