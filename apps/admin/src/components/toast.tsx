"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { errorText } from "@/lib/api";

type Kind = "success" | "error";
interface Toast { id: number; text: string; kind: Kind }

const ToastContext = createContext<(text: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

let nextId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((text: string, kind: Kind = "success") => {
    const id = ++nextId;
    setToasts((prev) => [...prev.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), kind === "error" ? 7000 : 3000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 inset-x-4 sm:left-auto sm:w-96 z-[100] space-y-2">
        {toasts.map((t) => <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={`px-4 py-3 rounded-lg shadow-lg text-sm text-white ${t.kind === "error" ? "bg-red-700" : "bg-varkaya-dark"}`}>{t.text}</div>)}
      </div>
    </ToastContext.Provider>
  );
}

/** Runs a change and says whether it worked. "Saved" only appears when the server accepted it. */
export function useAction() {
  const show = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (action: () => Promise<unknown>, done?: string): Promise<boolean> => {
    setBusy(true);
    try {
      await action();
      if (done) show(done);
      return true;
    } catch (err) {
      show(errorText(err), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }, [show]);
  return useMemo(() => ({ busy, run }), [busy, run]);
}
