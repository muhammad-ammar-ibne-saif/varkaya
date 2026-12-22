import { imageUrl, initials } from "@/lib/format";

export function DesignerAvatar({ designer, className }: { designer: { name: string; imageUrl: string | null }; className: string }) {
  const image = imageUrl(designer.imageUrl, 400);
  return (
    <div className={`rounded-full overflow-hidden bg-varkaya-primary/10 flex items-center justify-center ${className}`}>
      {image ? <img src={image} alt={designer.name} loading="lazy" className="w-full h-full object-cover" /> : <span aria-hidden="true" className="font-heading text-3xl sm:text-4xl text-varkaya-primary/60">{initials(designer.name)}</span>}
    </div>
  );
}
