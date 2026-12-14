import { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { Package, Warehouse, AlertTriangle, TrendingUp, XCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface DashboardData {
  totalProducts: number;
  totalWarehouses: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockItems: { itemCode: string; itemName: string; warehouse: string; quantity: number }[];
  outOfStockItems: { itemCode: string; itemName: string; warehouse: string; quantity: number }[];
  recentTransactions: any[];
  warehouseTotals: { name: string; totalUnits: number }[];
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data));
  }, []);

  if (!data) return <div className="text-center py-8">Loading dashboard...</div>;

  const stats = [
    { label: "Total Products", value: data.totalProducts, icon: Package, color: "bg-blue-500" },
    { label: "Available Units", value: data.totalUnits, icon: TrendingUp, color: "bg-green-500" },
    { label: "Low Stock", value: data.lowStockCount, icon: AlertTriangle, color: "bg-amber-500" },
    { label: "Out of Stock", value: data.outOfStockCount, icon: XCircle, color: "bg-red-500" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="mt-1 text-2xl font-bold">{s.value.toLocaleString()}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.color}`}>
                <s.icon className="h-5 w-5 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Warehouse Stock</h2>
          {data.warehouseTotals.length > 0 ? (
            <div style={{ height: Math.max(250, data.warehouseTotals.length * 40), overflowY: data.warehouseTotals.length > 6 ? "auto" : "hidden", maxHeight: 350 }}>
              <ResponsiveContainer width="100%" height={Math.max(250, data.warehouseTotals.length * 40)}>
                <BarChart data={data.warehouseTotals} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="totalUnits" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No warehouse data</p>
          )}
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Low Stock Alerts</h2>
          {data.lowStockItems.length === 0 && data.outOfStockItems.length === 0 ? (
            <p className="text-sm text-gray-500">All stock levels are healthy</p>
          ) : (
            <div className="max-h-[250px] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b text-left">
                    <th className="pb-2 font-medium">Item</th>
                    <th className="pb-2 font-medium">Warehouse</th>
                    <th className="pb-2 text-right font-medium">Qty</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.outOfStockItems, ...data.lowStockItems].map((item, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2">{item.itemName}</td>
                      <td className="py-2">{item.warehouse}</td>
                      <td className="py-2 text-right">{item.quantity}</td>
                      <td className="py-2">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                            item.quantity === 0
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {item.quantity === 0 ? "Out of stock" : "Low stock"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Recent Transactions</h2>
        {data.recentTransactions.length === 0 ? (
          <p className="text-sm text-gray-500">No transactions yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Item</th>
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 font-medium">From</th>
                  <th className="pb-2 font-medium">To</th>
                  <th className="pb-2 text-right font-medium">Qty</th>
                  <th className="pb-2 font-medium">By</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((t) => (
                  <tr key={t.id} className="border-b last:border-0">
                    <td className="py-2">{formatDate(t.createdAt)}</td>
                    <td className="py-2">{t.itemName}</td>
                    <td className="py-2">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          t.type === "INWARD"
                            ? "bg-green-100 text-green-700"
                            : t.type === "OUTWARD"
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td className="py-2">{t.fromWarehouse ?? "—"}</td>
                    <td className="py-2">{t.toWarehouse ?? "—"}</td>
                    <td className="py-2 text-right">{t.quantity}</td>
                    <td className="py-2">{t.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
