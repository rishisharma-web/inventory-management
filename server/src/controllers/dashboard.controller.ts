import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { LOW_STOCK_THRESHOLD } from "../lib/constants";

export async function getDashboard(_req: Request, res: Response) {
  const [
    totalProducts,
    totalWarehouses,
    inventoryData,
    lowStockItems,
    recentTransactions,
    warehouseTotals,
  ] = await Promise.all([
    prisma.item.count({ where: { isActive: true } }),
    prisma.warehouse.count({ where: { isActive: true } }),
    prisma.inventory.aggregate({
      where: { item: { isActive: true } },
      _sum: { quantity: true },
    }),
    prisma.inventory.findMany({
      where: {
        item: { isActive: true },
        quantity: { lte: LOW_STOCK_THRESHOLD },
      },
      include: { item: true, warehouse: true },
      orderBy: { quantity: "asc" },
    }),
    prisma.stockTransaction.findMany({
      include: {
        item: true,
        fromWarehouse: true,
        toWarehouse: true,
        performer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.warehouse.findMany({
      where: { isActive: true },
      include: {
        inventory: {
          where: { item: { isActive: true } },
          select: { quantity: true },
        },
      },
    }),
  ]);

  const lowStock = lowStockItems
    .filter((i) => i.quantity > 0)
    .map((i) => ({
      itemCode: i.item.itemCode,
      itemName: i.item.name,
      warehouse: i.warehouse.name,
      quantity: i.quantity,
    }));

  const outOfStock = lowStockItems
    .filter((i) => i.quantity === 0)
    .map((i) => ({
      itemCode: i.item.itemCode,
      itemName: i.item.name,
      warehouse: i.warehouse.name,
      quantity: 0,
    }));

  res.json({
    totalProducts,
    totalWarehouses,
    totalUnits: inventoryData._sum.quantity ?? 0,
    lowStockCount: lowStock.length,
    outOfStockCount: outOfStock.length,
    lowStockItems: lowStock,
    outOfStockItems: outOfStock,
    recentTransactions: recentTransactions.map((t) => ({
      id: t.id,
      itemCode: t.item.itemCode,
      itemName: t.item.name,
      type: t.type,
      quantity: t.quantity,
      fromWarehouse: t.fromWarehouse?.name ?? null,
      toWarehouse: t.toWarehouse?.name ?? null,
      performedBy: t.performer.name,
      createdAt: t.createdAt,
    })),
    warehouseTotals: warehouseTotals.map((w) => ({
      name: w.name,
      totalUnits: w.inventory.reduce((sum, i) => sum + i.quantity, 0),
    })),
  });
}
