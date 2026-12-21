"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/auth-provider";
import { Download, Bell, X } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const { admin } = useAuth();
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [showNotifBanner, setShowNotifBanner] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);

  // Register service worker
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  // Listen for install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
      const dismissed = localStorage.getItem("vk-pwa-dismissed");
      if (!dismissed) setShowInstallBanner(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Check push notification support
  useEffect(() => {
    if (!admin) return;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setPushSupported(supported);
    if (supported && Notification.permission === "default") {
      const dismissed = localStorage.getItem("vk-notif-dismissed");
      if (!dismissed) setShowNotifBanner(true);
    }
  }, [admin]);

  // Auto-subscribe if permission already granted
  useEffect(() => {
    if (!admin || !pushSupported) return;
    if (Notification.permission === "granted") {
      subscribeToPush();
    }
  }, [admin, pushSupported]);

  const subscribeToPush = useCallback(async () => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) return;

      const token = localStorage.getItem("varkaya_token");
      const vapidRes = await fetch(`${API}/api/admin/notifications/vapid-public-key`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!vapidRes.ok) return;
      const { publicKey } = await vapidRes.json();
      if (!publicKey) return;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      await fetch(`${API}/api/admin/notifications/push-subscribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
    } catch {
      // Push subscription failed silently
    }
  }, [admin]);

  const handleInstall = async () => {
    if (!installPrompt) return;
    (installPrompt as unknown as { prompt: () => void }).prompt();
    setShowInstallBanner(false);
    setInstallPrompt(null);
  };

  const handleEnableNotifications = async () => {
    const perm = await Notification.requestPermission();
    setShowNotifBanner(false);
    if (perm === "granted") {
      await subscribeToPush();
    }
  };

  const dismissInstall = () => {
    setShowInstallBanner(false);
    localStorage.setItem("vk-pwa-dismissed", "1");
  };

  const dismissNotif = () => {
    setShowNotifBanner(false);
    localStorage.setItem("vk-notif-dismissed", "1");
  };

  return (
    <>
      {children}

      {/* Install banner */}
      {showInstallBanner && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white border border-gray-200 rounded-xl shadow-lg p-4 z-50 flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 bg-[#7B2332]/10 rounded-lg flex items-center justify-center">
            <Download className="w-5 h-5 text-[#7B2332]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-gray-900">Install Varkaya Admin</p>
            <p className="text-xs text-gray-500 mt-0.5">Get instant access from your home screen</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleInstall}
                className="px-3 py-1.5 bg-[#7B2332] text-white text-xs font-medium rounded-lg hover:bg-[#5a1a26]"
              >
                Install
              </button>
              <button onClick={dismissInstall} className="px-3 py-1.5 text-gray-500 text-xs hover:text-gray-700">
                Not now
              </button>
            </div>
          </div>
          <button onClick={dismissInstall} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Notification permission banner */}
      {showNotifBanner && !showInstallBanner && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white border border-gray-200 rounded-xl shadow-lg p-4 z-50 flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
            <Bell className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-gray-900">Enable Notifications</p>
            <p className="text-xs text-gray-500 mt-0.5">Get real-time alerts for orders, payments & stock</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleEnableNotifications}
                className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700"
              >
                Enable
              </button>
              <button onClick={dismissNotif} className="px-3 py-1.5 text-gray-500 text-xs hover:text-gray-700">
                Not now
              </button>
            </div>
          </div>
          <button onClick={dismissNotif} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}
