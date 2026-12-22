import { ContentPage, contentMetadata } from "@/components/content-page";

export const generateMetadata = () => contentMetadata("refund");

export default function RefundPage() {
  return <ContentPage slug="refund" />;
}
