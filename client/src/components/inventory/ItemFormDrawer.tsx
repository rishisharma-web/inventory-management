import { useEffect, useState } from "react";
import api from "@/lib/api";
import { X } from "lucide-react";

interface Props {
  editItem: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ItemFormDrawer({ editItem, onClose, onSuccess }: Props) {
  const isEdit = !!editItem;
  const [name, setName] = useState(editItem?.itemName ?? "");
  const [category, setCategory] = useState(editItem?.category ?? "");
  const [warehouseId, setWarehouseId] = useState(0);
  const [openingQuantity, setOpeningQuantity] = useState("0");
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [correctionQty, setCorrectionQty] = useState(editItem?.quantity?.toString() ?? "");
  const [originalQty] = useState(editItem?.quantity ?? 0);

  useEffect(() => {
    api.get("/warehouses").then((r) => setWarehouses(r.data.filter((w: any) => w.isActive)));
  }, []);

  const handleSubmit = async () => {
    setError("");
    setSaving(true);
    try {
      if (isEdit) {
        await api.patch(`/items/${editItem.itemId}`, { name, category });
        const newQty = parseInt(correctionQty);
        if (!isNaN(newQty) && newQty !== originalQty) {
          await api.patch(`/inventory/${editItem.id}`, {
            newQuantity: newQty,
            expectedOldQuantity: originalQty,
          });
        }
      } else {
        await api.post("/items", {
          name,
          category,
          warehouseId,
          openingQuantity: parseInt(openingQuantity) || 0,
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

  const isValid = name.trim() && category.trim() && (isEdit || warehouseId > 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">{isEdit ? "Edit Item" : "Add New Item"}</h2>
          <button onClick={onClose} className="rounded p-1 hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 overflow-auto p-6" style={{ maxHeight: "calc(100vh - 140px)" }}>
          {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          {isEdit && (
            <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              Editing name and category will apply across all warehouses.
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Product name"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="e.g. Surveillance, Networking"
            />
          </div>
          {!isEdit && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium">Initial Warehouse</label>
                <select
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(parseInt(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value={0}>Select warehouse</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Opening Quantity</label>
                <input
                  type="number"
                  value={openingQuantity}
                  onChange={(e) => setOpeningQuantity(e.target.value)}
                  min={0}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
          {isEdit && (
            <div>
              <label className="mb-1 block text-sm font-medium">
                Quantity at {editItem.warehouseName} (correction)
              </label>
              <div className="rounded-lg bg-gray-50 p-2 text-sm text-gray-500 mb-2">
                Current balance: {originalQty}
              </div>
              <input
                type="number"
                value={correctionQty}
                onChange={(e) => setCorrectionQty(e.target.value)}
                min={0}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              {parseInt(correctionQty) !== originalQty && correctionQty !== "" && (
                <p className="mt-1 text-sm text-blue-600">
                  Difference: {(parseInt(correctionQty) || 0) - originalQty} units
                  (will record as {(parseInt(correctionQty) || 0) > originalQty ? "inward" : "outward"} correction)
                </p>
              )}
            </div>
          )}
        </div>
        <div className="border-t px-6 py-4">
          <button
            onClick={handleSubmit}
            disabled={!isValid || saving}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Item"}
          </button>
        </div>
      </div>
    </div>
  );
}
