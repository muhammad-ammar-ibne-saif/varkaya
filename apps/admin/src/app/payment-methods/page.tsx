"use client";

import { useState } from "react";
import { useAction } from "@/components/toast";
import { Button, Card, Empty, Input, Load, Page, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";

interface Method { id: string; method: string; label: string; enabled: boolean; order: number; config: string | null }

// Checkout can process these. An older version of the shop also listed cards, which never worked.
const ABOUT: Record<string, string> = {
  cod: "The customer pays the courier. New orders ask you to confirm them with the customer first.",
  jazzcash: "The customer sends the money to your account. Mark the order as paid once it has arrived.",
  easypaisa: "The customer sends the money to your account. Mark the order as paid once it has arrived.",
};

function readConfig(config: string | null): { accountNumber: string; accountName: string } {
  try {
    return { accountNumber: "", accountName: "", ...JSON.parse(config || "{}") };
  } catch {
    return { accountNumber: "", accountName: "" };
  }
}

export default function PaymentMethodsPage() {
  const state = useLoad<Method[]>("/api/admin/content/payment-methods");
  return (
    <Page title="Payment methods" subtitle="How customers can pay at checkout.">
      <Load state={state}>
        {(list) => {
          const methods = list.filter((m) => ABOUT[m.method]);
          return methods.length === 0 ? <Empty>No payment methods are set up in the database yet. Run the upgrade script to add them.</Empty> : <div className="space-y-5">{methods.map((m) => <MethodCard key={m.id} method={m} last={methods.filter((x) => x.enabled).length === 1 && m.enabled} reload={state.reload} />)}</div>;
        }}
      </Load>
      <CardLogos />
    </Page>
  );
}

/** Only changes the footer: the checkout cannot charge cards. */
function CardLogos() {
  const { busy, run } = useAction();
  const state = useLoad<{ show_card_logos?: boolean }>("/api/admin/content/settings");
  const save = (value: boolean) => run(async () => {
    await api("/api/admin/content/settings/show_card_logos", { method: "PUT", body: { value } });
    state.setData((s) => ({ ...s, show_card_logos: value }));
  }, "Saved");
  return (
    <Load state={state}>
      {(s) => (
        <div className="mt-5">
          <Card title="Card logos in the footer">
            <Toggle label="Show Visa and Mastercard" hint="This only shows the logos. Customers cannot pay by card at checkout until the shop is connected to a bank." checked={s.show_card_logos !== false} disabled={busy} onChange={save} />
          </Card>
        </div>
      )}
    </Load>
  );
}

function MethodCard({ method, last, reload }: { method: Method; last: boolean; reload: () => Promise<void> }) {
  const { busy, run } = useAction();
  const saved = readConfig(method.config);
  const [label, setLabel] = useState(method.label);
  const [account, setAccount] = useState(saved);
  const wallet = method.method !== "cod";
  const changed = label.trim() !== method.label || account.accountNumber !== saved.accountNumber || account.accountName !== saved.accountName;

  async function update(body: object) {
    await run(() => api(`/api/admin/content/payment-methods/${method.id}`, { method: "PUT", body }), "Saved");
    await reload();
  }

  return (
    <Card title={method.label} actions={<Toggle label="On" checked={method.enabled} disabled={busy || last} onChange={(enabled) => update({ enabled })} />}>
      <p className="text-sm text-gray-600 mb-4">{ABOUT[method.method]}{last && " At least one method must stay on."}</p>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void update({ label: label.trim(), ...(wallet && { config: account }) }); }}>
        <Input label="Name at checkout" required maxLength={60} value={label} onChange={(e) => setLabel(e.target.value)} />
        {wallet && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Account number" inputMode="tel" maxLength={40} value={account.accountNumber} onChange={(e) => setAccount({ ...account, accountNumber: e.target.value })} />
            <Input label="Account name" maxLength={100} value={account.accountName} onChange={(e) => setAccount({ ...account, accountName: e.target.value })} />
          </div>
        )}
        {wallet && !saved.accountNumber && <p className="text-sm bg-yellow-50 border border-yellow-200 rounded p-3">Without an account number, customers are told that you will contact them with the details.</p>}
        <Button type="submit" disabled={busy || !changed || !label.trim()}>{busy ? "Saving…" : "Save"}</Button>
      </form>
    </Card>
  );
}
