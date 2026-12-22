"use client";

import { useState } from "react";
import { Load, Page, Pager, Table } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

interface Log { id: string; action: string; entity: string; createdAt: string; details: { path?: string } | null; admin: { name: string; email: string } | null }

const PER_PAGE = 50;
const ACTIONS: Record<string, string> = { create: "Added", update: "Changed", delete: "Deleted" };
const label = (entity: string) => entity.replace(/-/g, " ");

export default function ActivityLogPage() {
  const [page, setPage] = useState(1);
  const state = useLoad<{ logs: Log[]; total: number }>(`/api/admin/settings/activity-log?page=${page}&limit=${PER_PAGE}`);
  return (
    <Page wide title="Activity log" subtitle="Every change made in the admin panel, and who made it.">
      <Load state={state}>
        {({ logs, total }) => (
          <>
            <Table head={[{ label: "When" }, { label: "Who" }, { label: "What" }, { label: "Details" }]} empty={logs.length === 0 && "Nothing has been changed yet."}>
              {logs.map((l) => <tr key={l.id}><td className="p-3 whitespace-nowrap">{formatDateTime(l.createdAt)}</td><td className="p-3">{l.admin?.name ?? "Unknown"}<div className="text-xs text-gray-600">{l.admin?.email}</div></td><td className="p-3">{ACTIONS[l.action] ?? l.action} {label(l.entity)}</td><td className="p-3 text-xs text-gray-600 font-mono break-all">{l.details?.path}</td></tr>)}
            </Table>
            <Pager page={page} pages={Math.ceil(total / PER_PAGE)} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
