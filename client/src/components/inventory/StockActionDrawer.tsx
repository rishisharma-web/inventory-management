import { useEffect, useState } from "react";
import api from "@/lib/api";
import { X } from "lucide-react";

interface Props {
  action: "inward" | "outward" | "transfer";
  fixedItem: { itemId: number; warehouseId: number } | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function StockActionDrawer({ action, fixedItem, onClose, onSuccess }: Props) {
  const [items, setItems] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [itemId, setItemId] = useState(fixedItem?.itemId ?? 0);
  const [warehouseId, setWarehouseId] = useState(fixedItem?.warehouseId ?? 0);
  const [toWarehouseId, setToWarehouseId] = useState(0);
  const [quantity, setQuantity] = useState("");
  const [remarks, setRemarks] = useState("");
  const [currentBalance, setCurrentBalance] = useState<number | null>(null);
  const [destBalance, setDestBalance] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/items").then((r) => setItems(r.data));
    api.get("/warehouses").then((r) => setWarehouses(r.data.filter((w: any) => w.isActive)));
  }, []);

  useEffect(() => {
    if (itemId && warehouseId) {
      api.get("/inventory", { params: { itemId, warehouseId } }).then((r) => {
        const row = r.data.data?.[0];
        setCurrentBalance(row?.quantity ?? 0);
      }).catch(() => setCurrentBalance(0));
    } else {
      setCurrentBalance(null);
    }
  }, [itemId, warehouseId]);

  useEffect(() => {
    if (action === "transfer" && itemId && toWarehouseId) {
      api.get("/inventory", { params: { itemId, warehouseId: toWarehouseId } }).then((r) => {
        const row = r.data.data?.[0];
        setDestBalance(row?.quantity ?? 0);
      }).catch(() => setDestBalance(0));
    } else {
      setDestBalance(null);
    }
  }, [action, itemId, toWarehouseId]);

  const qty = parseInt(quantity) || 0;
  const isSourceAction = action === "outward" || action === "transfer";
  const sourceLabel = isSourceAction ? "Source Warehouse" : "Destination Warehouse";

  const previewBalance = currentBalance !== null && qty > 0
    ? (isSourceAction ? currentBalance - qty : currentBalance + qty)
    : null;

  const previewDestBalance = action === "transfer" && destBalance !== null && qty > 0
    ? destBalance + qty
    : null;

  const isValid =
    itemId > 0 &&
    warehouseId > 0 &&
    qty > 0 &&
    (action !== "transfer" || (toWarehouseId > 0 && toWarehouseId !== warehouseId)) &&
    (previewBalance === null || previewBalance >= 0);

  const handleSubmit = async () => {
    setError("");
    setSaving(true);
    try {
      if (action === "inward") {
        await api.post("/stock/inward", { itemId, warehouseId, quantity: qty, remarks: remarks || undefined });
      } else if (action === "outward") {
        await api.post("/stock/outward", { itemId, warehouseId, quantity: qty, remarks: remarks || undefined });
      } else {
        await api.post("/stock/transfer", {
          itemId,
          fromWarehouseId: warehouseId,
          toWarehouseId,
          quantity: qty,
          remarks: remarks || undefined,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || "Operation failed");
    } finally {
      setSaving(false);
    }
  };

  const title = action === "inward" ? "Stock Inward" : action === "outward" ? "Stock Outward" : "Transfer Stock";
  const submitLabel = action === "inward" ? "Receive Stock" : action === "outward" ? "Issue Stock" : "Transfer Stock";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded p-1 hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 overflow-auto p-6" style={{ maxHeight: "calc(100vh - 140px)" }}>
          {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

          <div>
            <label className="mb-1 block text-sm font-medium">Product</label>
            <select
              value={itemId}
              onChange={(e) => setItemId(parseInt(e.target.value))}
              disabled={!!fixedItem}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
            >
              <option value={0}>Select product</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>{item.itemCode} — {item.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">{sourceLabel}</label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(parseInt(e.target.value))}
              disabled={!!fixedItem}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
            >
              <option value={0}>Select warehouse</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>

          {action === "transfer" && (
            <div>
              <label className="mb-1 block text-sm font-medium">Destination Warehouse</label>
              <select
                value={toWarehouseId}
                onChange={(e) => setToWarehouseId(parseInt(e.target.value))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value={0}>Select destination</option>
                {warehouses.filter((w) => w.id !== warehouseId).map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          )}

          {currentBalance !== null && (
            <div className="rounded-lg bg-gray-50 p-3 text-sm">
              <span className="text-gray-500">Current balance:</span>{" "}
              <span className="font-medium">{currentBalance} units</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium">Quantity</label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              min={1}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Enter quantity"
            />
          </div>

          {previewBalance !== null && qty > 0 && (
            <div className={`rounded-lg p-3 text-sm ${previewBalance < 0 ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"}`}>
              {isSourceAction ? "Source" : "Destination"} balance after: <span className="font-medium">{previewBalance} units</span>
              {previewBalance < 0 && <p className="mt-1 text-red-600">Insufficient stock!</p>}
            </div>
          )}

          {previewDestBalance !== null && qty > 0 && (
            <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              Destination balance after: <span className="font-medium">{previewDestBalance} units</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium">Remarks (optional)</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Add remarks..."
            />
          </div>
        </div>
        <div className="border-t px-6 py-4">
          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Processing..." : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
