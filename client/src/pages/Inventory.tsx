import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { Plus, MoreHorizontal, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import StockActionDrawer from "@/components/inventory/StockActionDrawer";
import ItemFormDrawer from "@/components/inventory/ItemFormDrawer";

interface InventoryRow {
  id: number;
  itemId: number;
  itemCode: string;
  itemName: string;
  category: string;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  status: string;
}

export default function Inventory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "ADMIN";

  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [warehouses, setWarehouses] = useState<{ id: number; name: string }[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerAction, setDrawerAction] = useState<"inward" | "outward" | "transfer">("inward");
  const [drawerItem, setDrawerItem] = useState<{ itemId: number; warehouseId: number } | null>(null);

  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);

  const [actionMenu, setActionMenu] = useState<number | null>(null);

  const [stockActionsOpen, setStockActionsOpen] = useState(false);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (warehouseFilter) params.warehouseId = warehouseFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const { data } = await api.get("/inventory", { params });
      setRows(data.data);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, warehouseFilter, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    api.get("/warehouses").then((r) =>
      setWarehouses(r.data.map((w: any) => ({ id: w.id, name: w.name })))
    );
    api.get("/items").then((r) => {
      const cats = [...new Set(r.data.map((i: any) => i.category))] as string[];
      setCategories(cats);
    });
  }, []);

  const clearFilters = () => {
    setSearch("");
    setWarehouseFilter("");
    setCategoryFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const openStockDrawer = (action: "inward" | "outward" | "transfer", item?: { itemId: number; warehouseId: number }) => {
    setDrawerAction(action);
    setDrawerItem(item ?? null);
    setDrawerOpen(true);
    setActionMenu(null);
    setStockActionsOpen(false);
  };

  const handleDelete = async (itemId: number) => {
    if (!confirm("Are you sure you want to delete this item? This will deactivate it.")) return;
    try {
      await api.delete(`/items/${itemId}`);
      fetchInventory();
    } catch (err: any) {
      alert(err.response?.data?.error || "Delete failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Inventory</h1>
        {isAdmin && (
          <div className="flex gap-2">
            <div className="relative">
              <button
                onClick={() => setStockActionsOpen(!stockActionsOpen)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50"
              >
                Stock Actions
              </button>
              {stockActionsOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setStockActionsOpen(false)} />
                  <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border bg-white py-1 shadow-lg">
                    <button onClick={() => openStockDrawer("inward")} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Stock Inward</button>
                    <button onClick={() => openStockDrawer("outward")} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Stock Outward</button>
                    <button onClick={() => openStockDrawer("transfer")} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Transfer Stock</button>
                  </div>
                </>
              )}
            </div>
            <button
              onClick={() => { setEditItem(null); setItemFormOpen(true); }}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Add Item
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search item or ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <select
          value={warehouseFilter}
          onChange={(e) => { setWarehouseFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Status</option>
          <option value="in">In Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
        {(search || warehouseFilter || categoryFilter || statusFilter) && (
          <button onClick={clearFilters} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
            <X className="h-4 w-4" /> Clear
          </button>
        )}
      </div>

      <div className="overflow-visible rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-left">
              <th className="px-4 py-3 font-medium">Item ID</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Warehouse</th>
              <th className="px-4 py-3 text-right font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {isAdmin && <th className="px-4 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No inventory items found</td></tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{row.itemCode}</td>
                  <td className="px-4 py-3 font-medium">{row.itemName}</td>
                  <td className="px-4 py-3">{row.category}</td>
                  <td className="px-4 py-3">{row.warehouseName}</td>
                  <td className="px-4 py-3 text-right font-medium">{row.quantity}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.status === "In stock"
                          ? "bg-green-100 text-green-700"
                          : row.status === "Low stock"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="relative">
                        <button
                          onClick={() => setActionMenu(actionMenu === row.id ? null : row.id)}
                          className="rounded p-1 hover:bg-gray-100"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {actionMenu === row.id && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setActionMenu(null)} />
                            <div className="absolute right-0 z-20 bottom-full mb-1 w-44 rounded-lg border bg-white py-1 shadow-lg">
                              <button onClick={() => openStockDrawer("inward", { itemId: row.itemId, warehouseId: row.warehouseId })} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Stock Inward</button>
                              <button onClick={() => openStockDrawer("outward", { itemId: row.itemId, warehouseId: row.warehouseId })} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Stock Outward</button>
                              <button onClick={() => openStockDrawer("transfer", { itemId: row.itemId, warehouseId: row.warehouseId })} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Transfer Stock</button>
                              <button
                                onClick={() => { setActionMenu(null); navigate(`/transactions?itemId=${row.itemId}&warehouseId=${row.warehouseId}`); }}
                                className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
                              >
                                View History
                              </button>
                              <button onClick={() => { setActionMenu(null); setEditItem(row); setItemFormOpen(true); }} className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100">Edit Item</button>
                              <button onClick={() => { setActionMenu(null); handleDelete(row.itemId); }} className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100">Delete Item</button>
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">Showing {rows.length} of {total} items</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="rounded-lg border p-2 hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="rounded-lg border p-2 hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {drawerOpen && (
        <StockActionDrawer
          action={drawerAction}
          fixedItem={drawerItem}
          onClose={() => setDrawerOpen(false)}
          onSuccess={fetchInventory}
        />
      )}

      {itemFormOpen && (
        <ItemFormDrawer
          editItem={editItem}
          onClose={() => setItemFormOpen(false)}
          onSuccess={fetchInventory}
        />
      )}
    </div>
  );
}
