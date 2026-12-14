import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import prisma from "../lib/prisma";

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "VIEWER"]),
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  role: z.enum(["ADMIN", "VIEWER"]).optional(),
  isActive: z.boolean().optional(),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6),
});

export async function listUsers(req: Request, res: Response) {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isRoot: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(users);
}

export async function createUser(req: Request, res: Response) {
  const data = createUserSchema.parse(req.body);

  if (data.role === "ADMIN" && !req.user!.isRoot) {
    res.status(403).json({ error: "Only the Root Admin can create Admin accounts" });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 10),
      role: data.role,
      mustChangePassword: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isRoot: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  res.status(201).json(user);
}

export async function updateUser(req: Request, res: Response) {
  const targetId = parseInt(req.params.id as string);
  const data = updateUserSchema.parse(req.body);
  const target = await prisma.user.findUnique({ where: { id: targetId } });

  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (target.isRoot) {
    res.status(403).json({ error: "Cannot modify the Root Admin account" });
    return;
  }

  if (targetId === req.user!.id) {
    res.status(403).json({ error: "Cannot modify your own account through user management" });
    return;
  }

  if (target.role === "ADMIN" && !req.user!.isRoot) {
    res.status(403).json({ error: "Only the Root Admin can modify Admin accounts" });
    return;
  }

  if (data.role === "ADMIN" && !req.user!.isRoot) {
    res.status(403).json({ error: "Only the Root Admin can promote users to Admin" });
    return;
  }

  if (data.email && data.email !== target.email) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      res.status(409).json({ error: "Email already in use" });
      return;
    }
  }

  const updated = await prisma.user.update({
    where: { id: targetId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isRoot: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  res.json(updated);
}

export async function resetPassword(req: Request, res: Response) {
  const targetId = parseInt(req.params.id as string);
  const { newPassword } = resetPasswordSchema.parse(req.body);
  const target = await prisma.user.findUnique({ where: { id: targetId } });

  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (target.isRoot) {
    res.status(403).json({ error: "Cannot reset Root Admin password" });
    return;
  }

  if (target.role === "ADMIN" && !req.user!.isRoot) {
    res.status(403).json({ error: "Only the Root Admin can reset Admin passwords" });
    return;
  }

  await prisma.user.update({
    where: { id: targetId },
    data: {
      passwordHash: await bcrypt.hash(newPassword, 10),
      mustChangePassword: true,
    },
  });

  res.json({ message: "Password reset successfully" });
}
