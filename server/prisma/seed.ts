import { PrismaClient, Role, TransactionType } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const rootEmail = process.env.ROOT_ADMIN_EMAIL || "admin@inventory.com";
  const rootPass = process.env.ROOT_ADMIN_PASSWORD || "Admin@123";
  const viewerEmail = process.env.DEMO_VIEWER_EMAIL || "viewer@inventory.com";
  const viewerPass = process.env.DEMO_VIEWER_PASSWORD || "Viewer@123";

  const rootAdmin = await prisma.user.upsert({
    where: { email: rootEmail },
    update: {},
    create: {
      name: "Root Admin",
      email: rootEmail,
      passwordHash: await bcrypt.hash(rootPass, 10),
      role: Role.ADMIN,
      isRoot: true,
      isActive: true,
      mustChangePassword: false,
    },
  });

  await prisma.user.upsert({
    where: { email: viewerEmail },
    update: {},
    create: {
      name: "Demo Viewer",
      email: viewerEmail,
      passwordHash: await bcrypt.hash(viewerPass, 10),
      role: Role.VIEWER,
      isRoot: false,
      isActive: true,
      mustChangePassword: false,
    },
  });

  const noida = await prisma.warehouse.upsert({
    where: { name: "Noida" },
    update: {},
    create: { name: "Noida", location: "Noida, Uttar Pradesh" },
  });

  const mundaka = await prisma.warehouse.upsert({
    where: { name: "Mundaka" },
    update: {},
    create: { name: "Mundaka", location: "Mundaka, Delhi" },
  });

  const items = [
    { itemCode: "ITM-001", name: "CCTV Camera", category: "Surveillance" },
    { itemCode: "ITM-002", name: "DVR", category: "Surveillance" },
    { itemCode: "ITM-003", name: "Network Switch", category: "Networking" },
  ];

  for (const itemData of items) {
    const item = await prisma.item.upsert({
      where: { itemCode: itemData.itemCode },
      update: {},
      create: itemData,
    });

    if (itemData.itemCode === "ITM-001") {
      const inv = await prisma.inventory.upsert({
        where: { itemId_warehouseId: { itemId: item.id, warehouseId: noida.id } },
        update: {},
        create: { itemId: item.id, warehouseId: noida.id, quantity: 100 },
      });
      const existing = await prisma.stockTransaction.findFirst({
        where: { itemId: item.id, toWarehouseId: noida.id, remarks: "Opening stock" },
      });
      if (!existing) {
        await prisma.stockTransaction.create({
          data: {
            itemId: item.id,
            type: TransactionType.INWARD,
            quantity: 100,
            toWarehouseId: noida.id,
            performedBy: rootAdmin.id,
            remarks: "Opening stock",
          },
        });
      }
    } else if (itemData.itemCode === "ITM-002") {
      await prisma.inventory.upsert({
        where: { itemId_warehouseId: { itemId: item.id, warehouseId: noida.id } },
        update: {},
        create: { itemId: item.id, warehouseId: noida.id, quantity: 50 },
      });
      const existing = await prisma.stockTransaction.findFirst({
        where: { itemId: item.id, toWarehouseId: noida.id, remarks: "Opening stock" },
      });
      if (!existing) {
        await prisma.stockTransaction.create({
          data: {
            itemId: item.id,
            type: TransactionType.INWARD,
            quantity: 50,
            toWarehouseId: noida.id,
            performedBy: rootAdmin.id,
            remarks: "Opening stock",
          },
        });
      }
    } else if (itemData.itemCode === "ITM-003") {
      await prisma.inventory.upsert({
        where: { itemId_warehouseId: { itemId: item.id, warehouseId: mundaka.id } },
        update: {},
        create: { itemId: item.id, warehouseId: mundaka.id, quantity: 40 },
      });
      const existing = await prisma.stockTransaction.findFirst({
        where: { itemId: item.id, toWarehouseId: mundaka.id, remarks: "Opening stock" },
      });
      if (!existing) {
        await prisma.stockTransaction.create({
          data: {
            itemId: item.id,
            type: TransactionType.INWARD,
            quantity: 40,
            toWarehouseId: mundaka.id,
            performedBy: rootAdmin.id,
            remarks: "Opening stock",
          },
        });
      }
    }
  }

  console.log("Seed completed: 2 users, 2 warehouses, 3 items with opening stock (190 total units)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
