export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="max-w-md mx-auto px-4 sm:px-8 py-14 sm:py-20">
      <h1 className="font-heading text-4xl font-normal text-center mb-2">{title}</h1>
      {subtitle && <p className="text-sm text-varkaya-text-light text-center">{subtitle}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return message ? <p role="alert" className="bg-red-50 border border-red-200 p-3 text-sm text-red-700">{message}</p> : null;
}
