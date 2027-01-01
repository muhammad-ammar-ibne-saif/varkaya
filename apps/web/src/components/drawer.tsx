"use client";

import { X } from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** A panel that slides in from the side. Closes with Escape and gives the focus back afterwards. */
export function Drawer({ open, onClose, side = "right", title, children }: {
  open: boolean;
  onClose: () => void;
  side?: "left" | "right";
  title: ReactNode;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCloseRef.current(); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open]);

  if (!mounted) return null;
  const hidden = side === "left" ? "-translate-x-full" : "translate-x-full";

  return createPortal(
    <>
      <div className={`fixed inset-0 bg-black/40 z-[80] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        inert={!open}
        className={`fixed top-0 ${side === "left" ? "left-0" : "right-0"} h-full w-[440px] max-w-[92vw] bg-varkaya-cream text-varkaya-dark z-[90] transition-transform duration-300 ease-out flex flex-col ${open ? "translate-x-0 shadow-2xl" : hidden}`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-varkaya-dark/20">
          <h2 className="text-[26px] font-medium tracking-[-0.03em]">{title}</h2>
          <button ref={closeButton} onClick={onClose} aria-label="Close" className="w-11 h-11 -mr-2.5 flex items-center justify-center hover:bg-black/5">
            <X size={24} strokeWidth={1.5} />
          </button>
        </div>
        {children}
      </div>
    </>,
    document.body
  );
}
