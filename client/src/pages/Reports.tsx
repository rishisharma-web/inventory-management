import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { downloadCSV, formatDate } from "@/lib/utils";
import { Download } from "lucide-react";

export default function Reports() {
  const [activeTab, setActiveTab] = useState<"stock" | "movements" | "warehouse">("stock");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reports</h1>

      <div className="flex gap-2">
        {[
          { key: "stock" as const, label: "Current Stock" },
          { key: "movements" as const, label: "Inward / Outward" },
          { key: "warehouse" as const, label: "Warehouse-wise" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.key ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50 border"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "stock" && <StockReport />}
      {activeTab === "movements" && <MovementReport />}
      {activeTab === "warehouse" && <WarehouseReport />}
    </div>
  );
}

function StockReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    api.get("/warehouses").then((r) => setWarehouses(r.data));
    api.get("/items").then((r) => setCategories([...new Set(r.data.map((i: any) => i.category))] as string[]));
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params: any = { limit: 100 };
    if (warehouseFilter) params.warehouseId = warehouseFilter;
    if (categoryFilter) params.category = categoryFilter;
    if (statusFilter) params.status = statusFilter;
    const { data } = await api.get("/inventory", { params });
    setData(data.data);
    setLoading(false);
  }, [warehouseFilter, categoryFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const exportCSV = async () => {
    const params: any = { limit: 10000 };
    if (warehouseFilter) params.warehouseId = warehouseFilter;
    if (categoryFilter) params.category = categoryFilter;
    if (statusFilter) params.status = statusFilter;
    const { data: all } = await api.get("/inventory", { params });
    downloadCSV(
      all.data.map((r: any) => ({
        "Item ID": r.itemCode,
        Name: r.itemName,
        Category: r.category,
        Warehouse: r.warehouseName,
        Quantity: r.quantity,
        Status: r.status,
      })),
      "current-stock-report.csv"
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <select value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All Warehouses</option>
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All Status</option>
          <option value="in">In Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
        <button onClick={exportCSV} className="ml-auto flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-left">
              <th className="px-4 py-3 font-medium">Item ID</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Warehouse</th>
              <th className="px-4 py-3 text-right font-medium">Quantity</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No data</td></tr>
            ) : data.map((r) => (
              <tr key={r.id} className="border-b last:border-0">
                <td className="px-4 py-3 font-mono text-xs">{r.itemCode}</td>
                <td className="px-4 py-3">{r.itemName}</td>
                <td className="px-4 py-3">{r.category}</td>
                <td className="px-4 py-3">{r.warehouseName}</td>
                <td className="px-4 py-3 text-right font-medium">{r.quantity}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    r.status === "In stock" ? "bg-green-100 text-green-700"
                      : r.status === "Low stock" ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                  }`}>{r.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MovementReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [itemFilter, setItemFilter] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");

  useEffect(() => {
    api.get("/items").then((r) => setItems(r.data));
    api.get("/warehouses").then((r) => setWarehouses(r.data));
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params: any = { limit: 100 };
    if (typeFilter !== "ALL") params.type = typeFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (itemFilter) params.itemId = itemFilter;
    if (warehouseFilter) params.warehouseId = warehouseFilter;
    const { data } = await api.get("/stock/transactions", { params });
    setData(data.data);
    setLoading(false);
  }, [typeFilter, startDate, endDate, itemFilter, warehouseFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const exportCSV = async () => {
    const params: any = { limit: 10000 };
    if (typeFilter !== "ALL") params.type = typeFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (itemFilter) params.itemId = itemFilter;
    if (warehouseFilter) params.warehouseId = warehouseFilter;
    const { data: all } = await api.get("/stock/transactions", { params });
    downloadCSV(
      all.data.map((t: any) => ({
        Date: formatDate(t.createdAt),
        Type: t.type,
        "Item Code": t.itemCode,
        Item: t.itemName,
        From: t.fromWarehouse ?? "",
        To: t.toWarehouse ?? "",
        Quantity: t.quantity,
        "Performed By": t.performedBy,
        Remarks: t.remarks ?? "",
      })),
      "movement-report.csv"
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
          <option value="ALL">All Types</option>
          <option value="INWARD">Inward</option>
          <option value="OUTWARD">Outward</option>
          <option value="TRANSFER">Transfer</option>
        </select>
        <select value={itemFilter} onChange={(e) => setItemFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All Products</option>
          {items.map((i) => <option key={i.id} value={i.id}>{i.itemCode} — {i.name}</option>)}
        </select>
        <select value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All Warehouses</option>
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
        <button onClick={exportCSV} className="ml-auto flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-left">
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium">From</th>
              <th className="px-4 py-3 font-medium">To</th>
              <th className="px-4 py-3 text-right font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">By</th>
              <th className="px-4 py-3 font-medium">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">No data</td></tr>
            ) : data.map((t) => (
              <tr key={t.id} className="border-b last:border-0">
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    t.type === "INWARD" ? "bg-green-100 text-green-700"
                      : t.type === "OUTWARD" ? "bg-red-100 text-red-700"
                      : "bg-blue-100 text-blue-700"
                  }`}>{t.type}</span>
                </td>
                <td className="px-4 py-3">{t.itemName}</td>
                <td className="px-4 py-3">{t.fromWarehouse ?? "—"}</td>
                <td className="px-4 py-3">{t.toWarehouse ?? "—"}</td>
                <td className="px-4 py-3 text-right font-medium">{t.quantity}</td>
                <td className="px-4 py-3">{t.performedBy}</td>
                <td className="px-4 py-3 text-gray-500">{t.remarks ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WarehouseReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/reports/warehouses").then((r) => { setData(r.data); setLoading(false); });
  }, []);

  const exportCSV = () => {
    const rows: any[] = [];
    data.forEach((w) => {
      w.items.forEach((i: any) => {
        rows.push({
          Warehouse: w.warehouseName,
          Location: w.location,
          "Item Code": i.itemCode,
          Item: i.itemName,
          Category: i.category,
          Quantity: i.quantity,
          Status: i.status,
        });
      });
    });
    downloadCSV(rows, "warehouse-report.csv");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={exportCSV} className="flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : data.length === 0 ? (
        <p className="text-gray-500">No data</p>
      ) : (
        data.map((w) => (
          <div key={w.warehouseId} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <h3 className="text-lg font-semibold">{w.warehouseName}</h3>
              <span className="text-sm text-gray-500">{w.location}</span>
              <div className="ml-auto flex gap-4 text-sm">
                <span><strong>{w.distinctProducts}</strong> products</span>
                <span><strong>{w.totalUnits}</strong> units</span>
                {w.lowStockCount > 0 && <span className="text-amber-600"><strong>{w.lowStockCount}</strong> low</span>}
                {w.outOfStockCount > 0 && <span className="text-red-600"><strong>{w.outOfStockCount}</strong> out</span>}
              </div>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 font-medium">Item Code</th>
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 text-right font-medium">Quantity</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {w.items.map((i: any, idx: number) => (
                  <tr key={idx} className="border-b last:border-0">
                    <td className="py-2 font-mono text-xs">{i.itemCode}</td>
                    <td className="py-2">{i.itemName}</td>
                    <td className="py-2">{i.category}</td>
                    <td className="py-2 text-right font-medium">{i.quantity}</td>
                    <td className="py-2">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        i.status === "In stock" ? "bg-green-100 text-green-700"
                          : i.status === "Low stock" ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                      }`}>{i.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  );
}
