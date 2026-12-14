import { Request, Response } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { receiveStock } from "../services/stock.service";

const createItemSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  warehouseId: z.number().int().positive(),
  openingQuantity: z.number().int().min(0).default(0),
});

const updateItemSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
});

let itemCounter: number | null = null;

async function getNextItemCode(): Promise<string> {
  if (itemCounter === null) {
    const last = await prisma.item.findFirst({ orderBy: { itemCode: "desc" } });
    itemCounter = last ? parseInt(last.itemCode.replace("ITM-", "")) : 0;
  }
  itemCounter++;
  return `ITM-${String(itemCounter).padStart(3, "0")}`;
}

export async function listItems(req: Request, res: Response) {
  const items = await prisma.item.findMany({
    where: { isActive: true },
    include: {
      inventory: {
        include: { warehouse: true },
      },
    },
    orderBy: { itemCode: "asc" },
  });
  res.json(items);
}

export async function createItem(req: Request, res: Response) {
  const data = createItemSchema.parse(req.body);
  const itemCode = await getNextItemCode();

  const warehouse = await prisma.warehouse.findUnique({ where: { id: data.warehouseId } });
  if (!warehouse || !warehouse.isActive) {
    res.status(400).json({ error: "Invalid or inactive warehouse" });
    return;
  }

  const item = await prisma.$transaction(async (tx) => {
    const newItem = await tx.item.create({
      data: { itemCode, name: data.name, category: data.category },
    });

    if (data.openingQuantity > 0) {
      await tx.inventory.create({
        data: { itemId: newItem.id, warehouseId: data.warehouseId, quantity: data.openingQuantity },
      });
      await tx.stockTransaction.create({
        data: {
          itemId: newItem.id,
          type: "INWARD",
          quantity: data.openingQuantity,
          toWarehouseId: data.warehouseId,
          performedBy: req.user!.id,
          remarks: "Opening stock",
        },
      });
    } else {
      await tx.inventory.create({
        data: { itemId: newItem.id, warehouseId: data.warehouseId, quantity: 0 },
      });
    }

    return newItem;
  });

  const result = await prisma.item.findUnique({
    where: { id: item.id },
    include: { inventory: { include: { warehouse: true } } },
  });
  res.status(201).json(result);
}

export async function updateItem(req: Request, res: Response) {
  const id = parseInt(req.params.id as string);
  const data = updateItemSchema.parse(req.body);

  const item = await prisma.item.findUnique({ where: { id } });
  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  const updated = await prisma.item.update({
    where: { id },
    data,
    include: { inventory: { include: { warehouse: true } } },
  });
  res.json(updated);
}

export async function deleteItem(req: Request, res: Response) {
  const id = parseInt(req.params.id as string);

  const item = await prisma.item.findUnique({
    where: { id },
    include: { inventory: true },
  });

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  const hasStock = item.inventory.some((i) => i.quantity > 0);
  if (hasStock) {
    res.status(409).json({ error: "Cannot delete item with remaining stock in any warehouse" });
    return;
  }

  await prisma.item.update({ where: { id }, data: { isActive: false } });
  res.json({ message: "Item deactivated" });
}
