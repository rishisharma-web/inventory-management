import { Request, Response } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";

const createWarehouseSchema = z.object({
  name: z.string().min(1),
  location: z.string().min(1),
});

const updateWarehouseSchema = z.object({
  name: z.string().min(1).optional(),
  location: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function listWarehouses(_req: Request, res: Response) {
  const warehouses = await prisma.warehouse.findMany({
    include: {
      inventory: {
        where: { quantity: { gt: 0 } },
        select: { quantity: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const result = warehouses.map((w) => ({
    id: w.id,
    name: w.name,
    location: w.location,
    isActive: w.isActive,
    totalUnits: w.inventory.reduce((sum, i) => sum + i.quantity, 0),
    createdAt: w.createdAt,
  }));

  res.json(result);
}

export async function createWarehouse(req: Request, res: Response) {
  const data = createWarehouseSchema.parse(req.body);

  const existing = await prisma.warehouse.findUnique({ where: { name: data.name } });
  if (existing) {
    res.status(409).json({ error: "Warehouse name already exists" });
    return;
  }

  const warehouse = await prisma.warehouse.create({ data });
  res.status(201).json(warehouse);
}

export async function updateWarehouse(req: Request, res: Response) {
  const id = parseInt(req.params.id as string);
  const data = updateWarehouseSchema.parse(req.body);

  const warehouse = await prisma.warehouse.findUnique({ where: { id } });
  if (!warehouse) {
    res.status(404).json({ error: "Warehouse not found" });
    return;
  }

  if (data.isActive === false) {
    const stockCount = await prisma.inventory.aggregate({
      where: { warehouseId: id, quantity: { gt: 0 } },
      _sum: { quantity: true },
    });
    if (stockCount._sum.quantity && stockCount._sum.quantity > 0) {
      res.status(409).json({ error: "Cannot deactivate warehouse with remaining stock" });
      return;
    }
  }

  if (data.name && data.name !== warehouse.name) {
    const existing = await prisma.warehouse.findUnique({ where: { name: data.name } });
    if (existing) {
      res.status(409).json({ error: "Warehouse name already exists" });
      return;
    }
  }

  const updated = await prisma.warehouse.update({ where: { id }, data });
  res.json(updated);
}
