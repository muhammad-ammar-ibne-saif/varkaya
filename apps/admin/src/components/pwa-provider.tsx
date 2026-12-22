"use client";

import { Bell, Download } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui";
import { api, errorText } from "@/lib/api";

interface InstallPromptEvent extends Event { prompt: () => Promise<void> }

function decodeKey(base64: string) {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function subscribeToPush() {
  const registration = await navigator.serviceWorker.ready;
  const { publicKey } = await api<{ publicKey: string }>("/api/admin/notifications/vapid-public-key");
  if (!publicKey) throw new Error("Push notifications are not set up on the server yet (VAPID keys are missing).");
  const key = decodeKey(publicKey);

  let subscription = await registration.pushManager.getSubscription();
  // A subscription made with an older key can never receive anything.
  const used = subscription?.options.applicationServerKey;
  if (subscription && used && String(new Uint8Array(used)) !== String(key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  // Sent every time, because the server may have lost it or another admin may have used this device.
  await api("/api/admin/notifications/push-subscribe", { method: "POST", body: { subscription: subscription.toJSON() } });
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const { admin } = useAuth();
  const toast = useToast();
  const [install, setInstall] = useState<InstallPromptEvent | null>(null);
  const [askNotifications, setAskNotifications] = useState(false);
  const adminId = admin?.id;

  useEffect(() => { navigator.serviceWorker?.register("/sw.js").catch((err) => console.error("Service worker failed:", err)); }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      if (localStorage.getItem("vk-pwa-dismissed")) return;
      e.preventDefault();
      setInstall(e as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    if (!adminId || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    if (Notification.permission === "granted") subscribeToPush().catch((err) => console.error("Push subscription failed:", err));
    else setAskNotifications(Notification.permission === "default" && !localStorage.getItem("vk-notif-dismissed"));
  }, [adminId]);

  const enable = useCallback(async () => {
    setAskNotifications(false);
    if ((await Notification.requestPermission()) !== "granted") return;
    try {
      await subscribeToPush();
      toast("Notifications are on for this device");
    } catch (err) {
      toast(errorText(err), "error");
    }
  }, [toast]);

  return (
    <>
      {children}
      {admin && install ? (
        <Banner icon={Download} title="Install Varkaya Admin" text="Open it from your home screen like an app." action="Install"
          onAccept={() => { void install.prompt(); setInstall(null); }} onDismiss={() => { localStorage.setItem("vk-pwa-dismissed", "1"); setInstall(null); }} />
      ) : admin && askNotifications ? (
        <Banner icon={Bell} title="Turn on notifications" text="Hear about new orders, payments and low stock at once." action="Turn on"
          onAccept={enable} onDismiss={() => { localStorage.setItem("vk-notif-dismissed", "1"); setAskNotifications(false); }} />
      ) : null}
    </>
  );
}

function Banner({ icon: Icon, title, text, action, onAccept, onDismiss }: { icon: typeof Bell; title: string; text: string; action: string; onAccept: () => void; onDismiss: () => void }) {
  return (
    <div role="region" aria-label={title} className="fixed bottom-4 inset-x-4 sm:left-auto sm:w-96 z-40 bg-white border border-gray-200 rounded-lg shadow-lg p-4 flex items-start gap-3">
      <Icon size={20} className="text-varkaya-primary flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-gray-600 mt-0.5 mb-3">{text}</p>
        <div className="flex gap-2"><Button className="!py-1.5" onClick={onAccept}>{action}</Button><Button variant="secondary" className="!py-1.5" onClick={onDismiss}>Not now</Button></div>
      </div>
    </div>
  );
}
