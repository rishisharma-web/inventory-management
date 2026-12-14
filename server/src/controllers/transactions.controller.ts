import { Request, Response } from "express";
import prisma from "../lib/prisma";

export async function getTransactions(req: Request, res: Response) {
  const {
    type,
    itemId,
    warehouseId,
    startDate,
    endDate,
    page = "1",
    limit = "20",
  } = req.query;

  const where: any = {};

  if (type && type !== "ALL") {
    where.type = type as string;
  }

  if (itemId) where.itemId = parseInt(itemId as string);

  if (warehouseId) {
    const whId = parseInt(warehouseId as string);
    where.OR = [{ fromWarehouseId: whId }, { toWarehouseId: whId }];
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate as string);
    if (endDate) {
      const end = new Date(endDate as string);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const pageNum = Math.max(1, parseInt(page as string));
  const pageSize = Math.min(100, Math.max(1, parseInt(limit as string)));

  const [transactions, total] = await Promise.all([
    prisma.stockTransaction.findMany({
      where,
      include: {
        item: true,
        fromWarehouse: true,
        toWarehouse: true,
        performer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
    }),
    prisma.stockTransaction.count({ where }),
  ]);

  const result = transactions.map((t) => ({
    id: t.id,
    itemCode: t.item.itemCode,
    itemName: t.item.name,
    type: t.type,
    quantity: t.quantity,
    fromWarehouse: t.fromWarehouse?.name ?? null,
    toWarehouse: t.toWarehouse?.name ?? null,
    performedBy: t.performer.name,
    remarks: t.remarks,
    createdAt: t.createdAt,
  }));

  res.json({ data: result, total, page: pageNum, totalPages: Math.ceil(total / pageSize) });
}
