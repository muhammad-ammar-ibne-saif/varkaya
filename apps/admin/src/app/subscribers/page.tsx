"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/toast";
import { Button, Load, Page, Pager, Table } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, plural, today } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

interface Subscriber { id: string; email: string; createdAt: string }
type List = { subscribers: Subscriber[]; total: number };
const PER_PAGE = 50;
const EXPORT_PAGE = 1000;

/** A leading = + - or @ would make a spreadsheet run the cell as a formula. */
const csvCell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export default function SubscribersPage() {
  const { busy, run } = useAction();
  const [page, setPage] = useState(1);
  const state = useLoad<List>(`/api/admin/settings/subscribers?page=${page}&limit=${PER_PAGE}`);

  const download = () => run(async () => {
    const all: Subscriber[] = [];
    for (let p = 1; ; p++) {
      const { subscribers } = await api<List>(`/api/admin/settings/subscribers?page=${p}&limit=${EXPORT_PAGE}`);
      all.push(...subscribers);
      if (subscribers.length < EXPORT_PAGE) break;
    }
    const csv = ["email,subscribed", ...all.map((s) => `${csvCell(s.email)},${s.createdAt.slice(0, 10)}`)].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `subscribers-${today()}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  return (
    <Page title="Newsletter" subtitle={state.data && plural(state.data.total, "subscriber")} actions={<Button variant="secondary" disabled={busy || !state.data?.total} onClick={download}><Download size={16} />Download list</Button>}>
      <Load state={state}>
        {({ subscribers, total }) => (
          <>
            <Table head={[{ label: "Email" }, { label: "Since" }]} empty={subscribers.length === 0 && "Nobody has signed up yet."}>
              {subscribers.map((s) => <tr key={s.id}><td className="p-3">{s.email}</td><td className="p-3 whitespace-nowrap">{formatDate(s.createdAt)}</td></tr>)}
            </Table>
            <Pager page={page} pages={Math.ceil(total / PER_PAGE)} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
