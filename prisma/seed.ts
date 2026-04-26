import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clean
  await prisma.deal.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.user.deleteMany();

  const hash = (p: string) => bcrypt.hash(p, 12);

  // ─── Users ────────────────────────────────────────────────────────────
  const [admin, owner1, owner2] = await Promise.all([
    prisma.user.create({
      data: { name: "Admin", email: "admin@dashtio.com", password: await hash("admin123456"), role: "super_admin" },
    }),
    prisma.user.create({
      data: { name: "Bong Dara", email: "bong@example.com", password: await hash("owner123456"), role: "owner" },
    }),
    prisma.user.create({
      data: { name: "Sok Phea", email: "sok@example.com", password: await hash("owner123456"), role: "owner" },
    }),
  ]);

  // ─── Shops ────────────────────────────────────────────────────────────
  const [shop1, shop2] = await Promise.all([
    prisma.shop.create({
      data: {
        name:        "Bong's Iced Coffee",
        description: "Most popular iced coffee in BKK1. Strong Cambodian brew, condensed milk, served cold.",
        category:    "cafe",
        phone:       "+855 12 345 678",
        telegram:    "@bongsicedcoffee",
        address:     "St. 278, BKK1, Phnom Penh",
        latitude:    11.5449,
        longitude:   104.9220,
        status:      "approved",
        ownerId:     owner1.id,
      },
    }),
    prisma.shop.create({
      data: {
        name:        "Sok's Barber",
        description: "Classic cuts, fades and beard trims. Clean equipment, no appointment needed.",
        category:    "barber",
        phone:       "+855 11 444 555",
        telegram:    "@soksbarber",
        address:     "St. 51, Wat Phnom, Phnom Penh",
        latitude:    11.5760,
        longitude:   104.9220,
        status:      "approved",
        ownerId:     owner2.id,
      },
    }),
  ]);

  // ─── Deals ────────────────────────────────────────────────────────────
  await Promise.all([
    prisma.deal.create({
      data: {
        title:         "$1 Iced Coffee All Day",
        description:   "Signature Cambodian iced coffee brewed strong, served cold. Limited 50 cups per day.",
        originalPrice: 2.5,
        dealPrice:     1.0,
        isActive:      true,
        shopId:        shop1.id,
      },
    }),
    prisma.deal.create({
      data: {
        title:         "Haircut + Wash — $4",
        description:   "Classic men's cut with shampoo & blow dry. Walk-ins welcome.",
        originalPrice: 7.0,
        dealPrice:     4.0,
        isActive:      true,
        shopId:        shop2.id,
      },
    }),
  ]);

  console.log("✅ Seed complete");
  console.log("   👤 Admin:  admin@dashtio.com / admin123456");
  console.log("   👤 Owner1: bong@example.com    / owner123456");
  console.log("   👤 Owner2: sok@example.com     / owner123456");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
