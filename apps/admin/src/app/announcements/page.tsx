"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save, Eye, EyeOff } from "lucide-react";

interface Announcement {
  id: string;
  text: string;
  link: string | null;
  visible: boolean;
  backgroundColor: string;
  textColor: string;
}

export default function AnnouncementsPage() {
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<Announcement>("/api/content/announcement").then(setAnnouncement);
  }, []);

  async function handleSave() {
    if (!announcement) return;
    setSaving(true);
    await api(`/api/admin/content/announcement/${announcement.id}`, {
      method: "PUT",
      body: JSON.stringify({
        text: announcement.text,
        link: announcement.link,
        visible: announcement.visible,
        backgroundColor: announcement.backgroundColor,
        textColor: announcement.textColor,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!announcement) {
    return <div className="p-8 text-gray-400 text-sm">Loading announcement bar...</div>;
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Announcement Bar</h1>
          <p className="text-sm text-gray-500 mt-1">Configure the announcement banner at the top of the storefront.</p>
        </div>
        <button
          onClick={() => {
            setAnnouncement({ ...announcement, visible: !announcement.visible });
          }}
          className={`px-4 py-2 text-sm rounded flex items-center gap-2 ${
            announcement.visible
              ? "bg-varkaya-green/10 text-varkaya-green"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {announcement.visible ? <Eye size={14} /> : <EyeOff size={14} />}
          {announcement.visible ? "Visible" : "Hidden"}
        </button>
      </div>

      {/* Preview */}
      <div className="mb-6 rounded-lg overflow-hidden border border-gray-100">
        <div className="text-[10px] font-medium text-gray-400 uppercase tracking-wider px-4 py-2 bg-gray-50">
          Preview
        </div>
        <div
          className="text-center py-2.5 text-xs tracking-wider"
          style={{
            background: announcement.backgroundColor,
            color: announcement.textColor,
          }}
        >
          {announcement.link ? (
            <span className="underline">{announcement.text || "Announcement text..."}</span>
          ) : (
            announcement.text || "Announcement text..."
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-100 p-6 space-y-4">
        <div>
          <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">
            Announcement Text
          </label>
          <input
            type="text"
            value={announcement.text}
            onChange={(e) => setAnnouncement({ ...announcement, text: e.target.value })}
            placeholder="e.g. Free shipping on orders over Rs. 5,000"
            className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
          />
        </div>
        <div>
          <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">
            Link URL (optional)
          </label>
          <input
            type="text"
            value={announcement.link || ""}
            onChange={(e) => setAnnouncement({ ...announcement, link: e.target.value || null })}
            placeholder="/collections/sale"
            className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:border-varkaya-primary"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">
              Background Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={announcement.backgroundColor}
                onChange={(e) => setAnnouncement({ ...announcement, backgroundColor: e.target.value })}
                className="w-8 h-8 rounded border border-gray-200 cursor-pointer"
              />
              <input
                type="text"
                value={announcement.backgroundColor}
                onChange={(e) => setAnnouncement({ ...announcement, backgroundColor: e.target.value })}
                className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">
              Text Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={announcement.textColor}
                onChange={(e) => setAnnouncement({ ...announcement, textColor: e.target.value })}
                className="w-8 h-8 rounded border border-gray-200 cursor-pointer"
              />
              <input
                type="text"
                value={announcement.textColor}
                onChange={(e) => setAnnouncement({ ...announcement, textColor: e.target.value })}
                className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs font-mono focus:outline-none focus:border-varkaya-primary"
              />
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
        >
          <Save size={14} /> {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
