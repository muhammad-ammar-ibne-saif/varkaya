"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Shield } from "lucide-react";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  lastLoginAt: string | null;
}

const ROLES = ["super_admin", "admin", "editor", "viewer"];

export default function AdminRolesPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<AdminUser[]>("/api/admin/settings/admins")
      .then(setAdmins)
      .finally(() => setLoading(false));
  }, []);

  async function changeRole(id: string, role: string) {
    await api(`/api/admin/settings/admins/${id}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    });
    setAdmins(admins.map((a) => (a.id === id ? { ...a, role } : a)));
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-light text-varkaya-dark">Admin Roles</h1>
        <p className="text-sm text-gray-500 mt-1">Manage admin users and their permissions.</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="text-left px-6 py-3">Name</th>
              <th className="text-left px-6 py-3">Email</th>
              <th className="text-left px-6 py-3">Role</th>
              <th className="text-left px-6 py-3">Status</th>
              <th className="text-left px-6 py-3">Last Login</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="text-center py-12 text-gray-400 text-sm">Loading...</td></tr>
            ) : admins.map((admin) => (
              <tr key={admin.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-6 py-3 text-sm font-medium text-varkaya-dark flex items-center gap-2">
                  <Shield size={14} className="text-varkaya-primary" />
                  {admin.name}
                </td>
                <td className="px-6 py-3 text-sm text-gray-600">{admin.email}</td>
                <td className="px-6 py-3">
                  <select
                    value={admin.role}
                    onChange={(e) => changeRole(admin.id, e.target.value)}
                    className="text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:border-varkaya-primary"
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
                  </select>
                </td>
                <td className="px-6 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${admin.active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                    {admin.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-3 text-sm text-gray-500">
                  {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString() : "Never"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
