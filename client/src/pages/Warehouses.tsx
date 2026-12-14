import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { Plus, Pencil } from "lucide-react";

export default function Warehouses() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchWarehouses = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/warehouses");
      setWarehouses(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWarehouses(); }, []);

  const openForm = (warehouse?: any) => {
    if (warehouse) {
      setEditId(warehouse.id);
      setName(warehouse.name);
      setLocation(warehouse.location);
    } else {
      setEditId(null);
      setName("");
      setLocation("");
    }
    setError("");
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    setError("");
    setSaving(true);
    try {
      if (editId) {
        await api.patch(`/warehouses/${editId}`, { name, location });
      } else {
        await api.post("/warehouses", { name, location });
      }
      setFormOpen(false);
      fetchWarehouses();
    } catch (err: any) {
      setError(err.response?.data?.error || "Operation failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id: number, isActive: boolean) => {
    try {
      await api.patch(`/warehouses/${id}`, { isActive: !isActive });
      fetchWarehouses();
    } catch (err: any) {
      alert(err.response?.data?.error || "Operation failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Warehouses</h1>
        {isAdmin && (
          <button
            onClick={() => openForm()}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Add Warehouse
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : warehouses.length === 0 ? (
          <p className="text-gray-500">No warehouses</p>
        ) : (
          warehouses.map((w) => (
            <div key={w.id} className={`rounded-xl bg-white p-5 shadow-sm ${!w.isActive ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{w.name}</h3>
                  <p className="text-sm text-gray-500">{w.location}</p>
                </div>
                {isAdmin && (
                  <button onClick={() => openForm(w)} className="rounded p-1 hover:bg-gray-100">
                    <Pencil className="h-4 w-4 text-gray-400" />
                  </button>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">{w.totalUnits.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Total units</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  w.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                }`}>
                  {w.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              {isAdmin && (
                <button
                  onClick={() => toggleActive(w.id, w.isActive)}
                  className="mt-3 text-xs text-gray-500 hover:text-gray-700"
                >
                  {w.isActive ? "Deactivate" : "Reactivate"}
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setFormOpen(false)} />
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold">{editId ? "Edit Warehouse" : "Add Warehouse"}</h2>
            {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Location</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setFormOpen(false)} className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button onClick={handleSubmit} disabled={!name.trim() || !location.trim() || saving} className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                  {saving ? "Saving..." : editId ? "Update" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
