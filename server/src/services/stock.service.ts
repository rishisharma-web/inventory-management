import prisma from "../lib/prisma";
import { TransactionType } from "@prisma/client";

export async function receiveStock(
  itemId: number,
  warehouseId: number,
  quantity: number,
  performedBy: number,
  remarks?: string
) {
  return prisma.$transaction(async (tx) => {
    const inventory = await tx.inventory.upsert({
      where: { itemId_warehouseId: { itemId, warehouseId } },
      update: { quantity: { increment: quantity } },
      create: { itemId, warehouseId, quantity },
    });

    await tx.stockTransaction.create({
      data: {
        itemId,
        type: TransactionType.INWARD,
        quantity,
        toWarehouseId: warehouseId,
        performedBy,
        remarks,
      },
    });

    return inventory;
  });
}

export async function issueStock(
  itemId: number,
  warehouseId: number,
  quantity: number,
  performedBy: number,
  remarks?: string
) {
  return prisma.$transaction(async (tx) => {
    const inventory = await tx.inventory.findUnique({
      where: { itemId_warehouseId: { itemId, warehouseId } },
      include: { warehouse: true },
    });

    if (!inventory || inventory.quantity < quantity) {
      const available = inventory?.quantity ?? 0;
      const whName = inventory?.warehouse?.name ?? "this warehouse";
      throw new Error(`Only ${available} units are available in ${whName}.`);
    }

    const updated = await tx.inventory.update({
      where: { id: inventory.id },
      data: { quantity: { decrement: quantity } },
    });

    await tx.stockTransaction.create({
      data: {
        itemId,
        type: TransactionType.OUTWARD,
        quantity,
        fromWarehouseId: warehouseId,
        performedBy,
        remarks,
      },
    });

    return updated;
  });
}

export async function transferStock(
  itemId: number,
  fromWarehouseId: number,
  toWarehouseId: number,
  quantity: number,
  performedBy: number,
  remarks?: string
) {
  if (fromWarehouseId === toWarehouseId) {
    throw new Error("Source and destination warehouses must be different.");
  }

  return prisma.$transaction(async (tx) => {
    const sourceInv = await tx.inventory.findUnique({
      where: { itemId_warehouseId: { itemId, warehouseId: fromWarehouseId } },
      include: { warehouse: true },
    });

    if (!sourceInv || sourceInv.quantity < quantity) {
      const available = sourceInv?.quantity ?? 0;
      const whName = sourceInv?.warehouse?.name ?? "source warehouse";
      throw new Error(`Only ${available} units are available in ${whName}.`);
    }

    await tx.inventory.update({
      where: { id: sourceInv.id },
      data: { quantity: { decrement: quantity } },
    });

    await tx.inventory.upsert({
      where: { itemId_warehouseId: { itemId, warehouseId: toWarehouseId } },
      update: { quantity: { increment: quantity } },
      create: { itemId, warehouseId: toWarehouseId, quantity },
    });

    await tx.stockTransaction.create({
      data: {
        itemId,
        type: TransactionType.TRANSFER,
        quantity,
        fromWarehouseId,
        toWarehouseId,
        performedBy,
        remarks,
      },
    });

    return { success: true };
  });
}

export async function correctStock(
  inventoryId: number,
  newQuantity: number,
  expectedOldQuantity: number,
  performedBy: number
) {
  return prisma.$transaction(async (tx) => {
    const inv = await tx.inventory.findUnique({
      where: { id: inventoryId },
    });

    if (!inv) throw new Error("Inventory record not found.");
    if (inv.quantity !== expectedOldQuantity) {
      throw new Error(
        `Balance has changed. Expected ${expectedOldQuantity}, current is ${inv.quantity}. Please refresh and try again.`
      );
    }

    const diff = newQuantity - inv.quantity;
    if (diff === 0) return inv;

    const updated = await tx.inventory.update({
      where: { id: inv.id },
      data: { quantity: newQuantity },
    });

    await tx.stockTransaction.create({
      data: {
        itemId: inv.itemId,
        type: diff > 0 ? TransactionType.INWARD : TransactionType.OUTWARD,
        quantity: Math.abs(diff),
        ...(diff > 0
          ? { toWarehouseId: inv.warehouseId }
          : { fromWarehouseId: inv.warehouseId }),
        performedBy,
        remarks: "Inventory correction",
      },
    });

    return updated;
  });
}
