import { ContentPage, contentMetadata } from "@/components/content-page";

export const generateMetadata = () => contentMetadata("custom-order-policy");

export default function CustomOrderPolicyPage() {
  return <ContentPage slug="custom-order-policy" />;
}
