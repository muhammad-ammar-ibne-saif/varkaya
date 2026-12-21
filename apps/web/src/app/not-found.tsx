import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-7xl mx-auto px-8 py-24 text-center">
      <h1 className="font-heading text-6xl font-light text-varkaya-dark mb-4">404</h1>
      <p className="text-lg text-varkaya-text-light mb-8">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link
        href="/"
        className="inline-block px-8 py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90"
      >
        Back to Home
      </Link>
    </div>
  );
}
