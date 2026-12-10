"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Clock } from "lucide-react";

interface LogEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: unknown;
  createdAt: string;
  admin: { name: string; email: string } | null;
}

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<{ logs: LogEntry[]; total: number }>(`/api/admin/settings/activity-log?page=${page}&limit=30`)
      .then((data) => { setLogs(data.logs); setTotal(data.total); })
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Activity Log</h1>
        <p className="text-sm text-gray-500 mt-1">{total} total entries</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-sm">Loading...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">No activity yet</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {logs.map((log) => (
              <div key={log.id} className="px-6 py-3 flex items-start gap-3 hover:bg-gray-50/50">
                <Clock size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-varkaya-dark">
                    <span className="font-medium">{log.admin?.name || "System"}</span>
                    {" "}
                    <span className="text-gray-600">{log.action}</span>
                    {" "}
                    <span className="font-medium">{log.entity}</span>
                    {log.entityId && <span className="text-gray-400 text-xs ml-1">#{log.entityId.slice(0, 8)}</span>}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {total > 30 && (
        <div className="flex justify-center gap-2 mt-4">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 text-sm border rounded disabled:opacity-40">Previous</button>
          <span className="px-3 py-1 text-sm text-gray-500">Page {page} of {Math.ceil(total / 30)}</span>
          <button disabled={page >= Math.ceil(total / 30)} onClick={() => setPage(page + 1)} className="px-3 py-1 text-sm border rounded disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
