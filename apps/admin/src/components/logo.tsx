/** The logo of the shop. The file is dark red, so dark areas show it in white. */
export function Logo({ light, className }: { light?: boolean; className: string }) {
  return <img src="/logo.png" alt="Varkaya" width={391} height={76} className={`w-auto ${light ? "brightness-0 invert" : ""} ${className}`} />;
}
