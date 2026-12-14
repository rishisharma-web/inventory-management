import { Request, Response } from "express";
import { z } from "zod";
import { receiveStock, issueStock, transferStock } from "../services/stock.service";

const inwardSchema = z.object({
  itemId: z.number().int().positive(),
  warehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  remarks: z.string().optional(),
});

const outwardSchema = z.object({
  itemId: z.number().int().positive(),
  warehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  remarks: z.string().optional(),
});

const transferSchema = z.object({
  itemId: z.number().int().positive(),
  fromWarehouseId: z.number().int().positive(),
  toWarehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  remarks: z.string().optional(),
});

export async function stockInward(req: Request, res: Response) {
  const data = inwardSchema.parse(req.body);
  try {
    const result = await receiveStock(
      data.itemId,
      data.warehouseId,
      data.quantity,
      req.user!.id,
      data.remarks
    );
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}

export async function stockOutward(req: Request, res: Response) {
  const data = outwardSchema.parse(req.body);
  try {
    const result = await issueStock(
      data.itemId,
      data.warehouseId,
      data.quantity,
      req.user!.id,
      data.remarks
    );
    res.json(result);
  } catch (err: any) {
    res.status(409).json({ error: err.message });
  }
}

export async function stockTransfer(req: Request, res: Response) {
  const data = transferSchema.parse(req.body);
  try {
    const result = await transferStock(
      data.itemId,
      data.fromWarehouseId,
      data.toWarehouseId,
      data.quantity,
      req.user!.id,
      data.remarks
    );
    res.json(result);
  } catch (err: any) {
    res.status(409).json({ error: err.message });
  }
}
