import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 py-24 text-center">
      <h1 className="font-heading text-4xl font-light mb-4">We could not find this page</h1>
      <p className="text-sm text-varkaya-text-light mb-8">It may have moved, or the product is no longer available.</p>
      <div className="flex gap-3 justify-center flex-wrap"><Link href="/products" className="btn-primary">Shop all products</Link><Link href="/search" className="btn-outline">Search</Link></div>
    </div>
  );
}
