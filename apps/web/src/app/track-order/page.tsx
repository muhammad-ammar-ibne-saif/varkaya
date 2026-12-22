import type { Metadata } from "next";
import { TrackOrder } from "./track-order";

export const metadata: Metadata = { title: "Track your order", robots: { index: false } };

export default function TrackOrderPage() {
  return <TrackOrder />;
}
