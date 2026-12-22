"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Input, Load, Page, Pager, Table, Tabs } from "@/components/ui";
import { formatDateTime, money, plural } from "@/lib/format";
import { ORDER_STATUSES, orderStatus, paymentMethod } from "@/lib/orders";
import { useDebounced, useLoad } from "@/lib/use-load";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string;
  paymentMethod: string;
  paymentStatus: string;
  total: string;
  createdAt: string;
  items: { quantity: number }[];
}

export default function OrdersPage() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ status, search: useDebounced(search.trim()), page: String(page) });
  const state = useLoad<{ orders: Order[]; total: number; pages: number }>(`/api/admin/orders?${query}`);

  return (
    <Page wide title="Orders" subtitle={state.data && plural(state.data.total, "order")}>
      <Input label="Find an order" type="search" placeholder="Order number, name, email or phone" wrapperClass="max-w-md mb-4" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <Tabs value={status} onChange={(s) => { setStatus(s); setPage(1); }} options={[{ value: "all", label: "All" }, ...ORDER_STATUSES]} />
      <Load state={state}>
        {({ orders, pages }) => (
          <>
            <Table head={[{ label: "Order" }, { label: "Customer" }, { label: "Payment" }, { label: "Status" }, { label: "Total", right: true }]} empty={orders.length === 0 && "No orders found."}>
              {orders.map((o) => {
                const s = orderStatus(o.status);
                return (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="p-3 whitespace-nowrap"><Link href={`/orders/${o.id}`} className="font-medium text-varkaya-primary hover:underline">{o.orderNumber}</Link><div className="text-xs text-gray-500">{formatDateTime(o.createdAt)}</div></td>
                    <td className="p-3">{o.customerName}<div className="text-xs text-gray-500">{o.customerPhone || o.customerEmail}</div></td>
                    <td className="p-3 whitespace-nowrap">{paymentMethod(o.paymentMethod)}<div className={`text-xs ${o.paymentStatus === "paid" ? "text-green-700" : "text-gray-500"}`}>{o.paymentStatus === "pending" ? "Not received" : o.paymentStatus === "paid" ? "Received" : "Refunded"}</div></td>
                    <td className="p-3"><Badge color={s.color}>{s.label}</Badge></td>
                    <td className="p-3 text-right whitespace-nowrap font-medium">{money(o.total)}<div className="text-xs text-gray-500 font-normal">{plural(o.items.reduce((n, i) => n + i.quantity, 0), "piece")}</div></td>
                  </tr>
                );
              })}
            </Table>
            <Pager page={page} pages={pages} onChange={setPage} />
          </>
        )}
      </Load>
    </Page>
  );
}
