"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useAction } from "@/components/toast";
import { Button, Card, ErrorBox, Input, inputClass, Load, Page, Table } from "@/components/ui";
import { api, setToken } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

interface TeamMember { id: string; name: string; email: string; role: string; active: boolean; lastLoginAt: string | null }

const ROLES = [
  { value: "super_admin", label: "Super admin", can: "everything, including roles" },
  { value: "admin", label: "Admin", can: "everything except roles" },
  { value: "editor", label: "Editor", can: "products, orders and website content, but not finance or settings" },
  { value: "viewer", label: "Viewer", can: "look at everything, change nothing" },
];

export default function TeamPage() {
  const { admin } = useAuth();
  const { busy, run } = useAction();
  const state = useLoad<TeamMember[]>("/api/admin/settings/admins");

  async function changeRole(member: TeamMember, role: string) {
    await run(() => api(`/api/admin/settings/admins/${member.id}/role`, { method: "PUT", body: { role } }), "Role changed");
    await state.reload();
  }

  return (
    <Page title="Team and password" subtitle="Who can use the admin panel, and what they may do.">
      <Load state={state}>
        {(team) => (
          <Table head={[{ label: "Name" }, { label: "Role" }, { label: "Last sign-in" }]}>
            {team.map((m) => (
              <tr key={m.id}>
                <td className="p-3">{m.name}{m.id === admin?.id && " (you)"}<div className="text-xs text-gray-600">{m.email}</div></td>
                <td className="p-3 min-w-40">{admin?.role === "super_admin" && m.id !== admin.id ? <select aria-label={`Role of ${m.name}`} disabled={busy} value={m.role} onChange={(e) => changeRole(m, e.target.value)} className={inputClass}>{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select> : ROLES.find((r) => r.value === m.role)?.label ?? m.role}</td>
                <td className="p-3 whitespace-nowrap">{m.lastLoginAt ? formatDateTime(m.lastLoginAt) : "Never"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Load>
      <ul className="text-xs text-gray-600 mt-3 mb-6 space-y-1">{ROLES.map((r) => <li key={r.value}><strong className="font-medium">{r.label}</strong>: {r.can}.</li>)}</ul>
      <PasswordForm />
    </Page>
  );
}

function PasswordForm() {
  const { busy, run } = useAction();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = next.length < 10 ? "Use at least 10 characters." : next !== repeat ? "The two new passwords are not the same." : "";
    setError(problem);
    if (problem) return;
    if (await run(async () => setToken((await api<{ token: string }>("/api/auth/password", { method: "PUT", body: { currentPassword: current, newPassword: next } })).token), "Password changed. Other devices are signed out.")) {
      setCurrent(""); setNext(""); setRepeat("");
    }
  }

  return (
    <Card title="Change your password" className="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBox message={error} />}
        <Input label="Current password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        <Input label="New password" type="password" autoComplete="new-password" required hint="At least 10 characters" value={next} onChange={(e) => setNext(e.target.value)} />
        <Input label="New password again" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Change password"}</Button>
      </form>
    </Card>
  );
}
