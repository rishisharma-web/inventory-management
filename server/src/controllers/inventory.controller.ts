import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { LOW_STOCK_THRESHOLD } from "../lib/constants";
import { correctStock } from "../services/stock.service";

export async function getInventory(req: Request, res: Response) {
  const { itemId, warehouseId, category, status, search, page = "1", limit = "20" } = req.query;

  const where: any = {
    item: { isActive: true },
  };

  if (itemId) where.itemId = parseInt(itemId as string);
  if (warehouseId) where.warehouseId = parseInt(warehouseId as string);
  if (category) where.item = { ...where.item, category: category as string };
  if (search) {
    where.OR = [
      { item: { name: { contains: search as string, mode: "insensitive" } } },
      { item: { itemCode: { contains: search as string, mode: "insensitive" } } },
    ];
  }

  if (status === "low") {
    where.quantity = { gt: 0, lte: LOW_STOCK_THRESHOLD };
  } else if (status === "out") {
    where.quantity = 0;
  } else if (status === "in") {
    where.quantity = { gt: LOW_STOCK_THRESHOLD };
  }

  const pageNum = Math.max(1, parseInt(page as string));
  const pageSize = Math.min(100, Math.max(1, parseInt(limit as string)));

  const [items, total] = await Promise.all([
    prisma.inventory.findMany({
      where,
      include: {
        item: true,
        warehouse: true,
      },
      orderBy: [{ item: { itemCode: "asc" } }, { warehouse: { name: "asc" } }],
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
    }),
    prisma.inventory.count({ where }),
  ]);

  const result = items.map((inv) => ({
    id: inv.id,
    itemId: inv.itemId,
    itemCode: inv.item.itemCode,
    itemName: inv.item.name,
    category: inv.item.category,
    warehouseId: inv.warehouseId,
    warehouseName: inv.warehouse.name,
    quantity: inv.quantity,
    status:
      inv.quantity === 0
        ? "Out of stock"
        : inv.quantity <= LOW_STOCK_THRESHOLD
        ? "Low stock"
        : "In stock",
  }));

  res.json({ data: result, total, page: pageNum, totalPages: Math.ceil(total / pageSize) });
}

export async function correctInventory(req: Request, res: Response) {
  const id = parseInt(req.params.id as string);
  const { newQuantity, expectedOldQuantity } = req.body;

  if (typeof newQuantity !== "number" || newQuantity < 0 || !Number.isInteger(newQuantity)) {
    res.status(400).json({ error: "New quantity must be a non-negative integer" });
    return;
  }

  try {
    const updated = await correctStock(id, newQuantity, expectedOldQuantity, req.user!.id);
    res.json(updated);
  } catch (err: any) {
    res.status(409).json({ error: err.message });
  }
}
