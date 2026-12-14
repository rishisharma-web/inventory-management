import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { LOW_STOCK_THRESHOLD } from "../lib/constants";

export async function getWarehouseReport(req: Request, res: Response) {
  const { warehouseId, itemId } = req.query;

  const where: any = { isActive: true };
  if (warehouseId) where.id = parseInt(warehouseId as string);

  const warehouses = await prisma.warehouse.findMany({
    where,
    include: {
      inventory: {
        where: {
          item: { isActive: true },
          ...(itemId ? { itemId: parseInt(itemId as string) } : {}),
        },
        include: { item: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const result = warehouses.map((w) => {
    const items = w.inventory;
    return {
      warehouseId: w.id,
      warehouseName: w.name,
      location: w.location,
      distinctProducts: items.length,
      totalUnits: items.reduce((sum, i) => sum + i.quantity, 0),
      lowStockCount: items.filter((i) => i.quantity > 0 && i.quantity <= LOW_STOCK_THRESHOLD).length,
      outOfStockCount: items.filter((i) => i.quantity === 0).length,
      items: items.map((i) => ({
        itemCode: i.item.itemCode,
        itemName: i.item.name,
        category: i.item.category,
        quantity: i.quantity,
        status:
          i.quantity === 0
            ? "Out of stock"
            : i.quantity <= LOW_STOCK_THRESHOLD
            ? "Low stock"
            : "In stock",
      })),
    };
  });

  res.json(result);
}
