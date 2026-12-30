export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center mb-8 sm:mb-12">
      <h1 className="font-heading text-3xl sm:text-5xl font-normal">{title}</h1>
      {subtitle && <p className="text-sm text-varkaya-text-light mt-3 max-w-lg mx-auto">{subtitle}</p>}
    </div>
  );
}
