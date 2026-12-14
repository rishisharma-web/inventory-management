import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { Plus, Pencil, KeyRound } from "lucide-react";
import { formatDateOnly } from "@/lib/utils";

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editUser, setEditUser] = useState<any | null>(null);
  const [resetUser, setResetUser] = useState<any | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "VIEWER">("VIEWER");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [resetPassword, setResetPasswordVal] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await api.get("/users");
    setUsers(data);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const openCreate = () => {
    setEditUser(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole(currentUser?.isRoot ? "VIEWER" : "VIEWER");
    setError("");
    setFormOpen(true);
  };

  const openEdit = (u: any) => {
    setEditUser(u);
    setName(u.name);
    setEmail(u.email);
    setRole(u.role);
    setError("");
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    setError("");
    setSaving(true);
    try {
      if (editUser) {
        const payload: any = { name, email };
        if (currentUser?.isRoot) payload.role = role;
        await api.patch(`/users/${editUser.id}`, payload);
      } else {
        await api.post("/users", { name, email, password, role });
      }
      setFormOpen(false);
      fetchUsers();
    } catch (err: any) {
      setError(err.response?.data?.error || "Operation failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id: number, isActive: boolean) => {
    try {
      await api.patch(`/users/${id}`, { isActive: !isActive });
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error || "Operation failed");
    }
  };

  const handleReset = async () => {
    setResetError("");
    setResetting(true);
    try {
      await api.patch(`/users/${resetUser.id}/reset-password`, { newPassword: resetPassword });
      setResetUser(null);
      setResetPasswordVal("");
    } catch (err: any) {
      setResetError(err.response?.data?.error || "Reset failed");
    } finally {
      setResetting(false);
    }
  };

  const canManage = (u: any) => {
    if (u.isRoot) return false;
    if (u.id === currentUser?.id) return false;
    if (u.role === "ADMIN" && !currentUser?.isRoot) return false;
    return true;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Users</h1>
        <button onClick={openCreate} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Add User
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-left">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : users.map((u) => (
              <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">
                  {u.name}
                  {u.isRoot && <span className="ml-2 rounded bg-purple-100 px-1.5 py-0.5 text-xs text-purple-700">Root</span>}
                </td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    u.role === "ADMIN" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"
                  }`}>{u.role}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    u.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}>{u.isActive ? "Active" : "Inactive"}</span>
                  {u.mustChangePassword && <span className="ml-1 text-xs text-amber-600">(must change pwd)</span>}
                </td>
                <td className="px-4 py-3">{formatDateOnly(u.createdAt)}</td>
                <td className="px-4 py-3">
                  {canManage(u) ? (
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(u)} className="rounded p-1 hover:bg-gray-100" title="Edit">
                        <Pencil className="h-4 w-4 text-gray-400" />
                      </button>
                      <button onClick={() => { setResetUser(u); setResetPasswordVal(""); setResetError(""); }} className="rounded p-1 hover:bg-gray-100" title="Reset password">
                        <KeyRound className="h-4 w-4 text-gray-400" />
                      </button>
                      <button onClick={() => toggleActive(u.id, u.isActive)} className="rounded px-2 py-1 text-xs hover:bg-gray-100">
                        {u.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setFormOpen(false)} />
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold">{editUser ? "Edit User" : "Create User"}</h2>
            {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              {!editUser && (
                <div>
                  <label className="mb-1 block text-sm font-medium">Temporary Password</label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm" />
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "ADMIN" | "VIEWER")}
                  disabled={!currentUser?.isRoot}
                  className="w-full rounded-lg border px-3 py-2 text-sm disabled:bg-gray-100"
                >
                  <option value="VIEWER">Viewer</option>
                  {currentUser?.isRoot && <option value="ADMIN">Admin</option>}
                </select>
                {!currentUser?.isRoot && <p className="mt-1 text-xs text-gray-500">Only the Root Admin can assign the Admin role</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setFormOpen(false)} className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button onClick={handleSubmit} disabled={!name || !email || (!editUser && !password) || saving} className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                  {saving ? "Saving..." : editUser ? "Update" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setResetUser(null)} />
          <div className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold">Reset Password</h2>
            <p className="mb-3 text-sm text-gray-500">Set a new temporary password for <strong>{resetUser.name}</strong></p>
            {resetError && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{resetError}</div>}
            <input
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder="New temporary password"
              className="mb-4 w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <button onClick={() => setResetUser(null)} className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={handleReset} disabled={resetPassword.length < 6 || resetting} className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {resetting ? "Resetting..." : "Reset"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
