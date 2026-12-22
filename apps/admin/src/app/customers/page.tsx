"use client";

import { useState } from "react";
import { Input, Load, Page, Pager, Table } from "@/components/ui";
import { formatDate, plural } from "@/lib/format";
import { useDebounced, useLoad } from "@/lib/use-load";

interface Customer { id: string; name: string; email: string; phone: string | null; createdAt: string }

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ search: useDebounced(search.trim()), page: String(page) });
  const state = useLoad<{ customers: Customer[]; total: number; pages: number }>(`/api/admin/settings/customers?${query}`);

  return (
    <Page wide title="Customers" subtitle={state.data && `${plural(state.data.total, "account")}. Guests who order without an account appear under Orders.`}>
      <Input label="Find a customer" type="search" placeholder="Name or email" wrapperClass="max-w-md mb-5" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <Load state={state}>
        {({ customers, pages }) => (
          <>
            <Table head={[{ label: "Name" }, { label: "Email" }, { label: "Phone" }, { label: "Joined" }]} empty={customers.length === 0 && "No customers found."}>
              {customers.map((c) => <tr key={c.id}><td className="p-3 font-medium">{c.name}</td><td className="p-3"><a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a></td><td className="p-3 whitespace-nowrap">{c.phone || "Not given"}</td><td className="p-3 whitespace-nowrap">{formatDate(c.createdAt)}</td></tr>)}
            </Table>
            <Pager page={page} pages={pages} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
