import { PrismaClient } from "./generated/prisma/client";

const prisma = new PrismaClient();
const company = "Nawabi Dastarkhwan";

const items = [
  { outlet: "AMINABAD", code: "ND536", section: "Bread", name: "Sheermal", fullPrice: 60, halfPrice: 40, station: "Sweet" },
  { outlet: "HAZRATGANJ", code: "ND523", section: "Curry", name: "Mutton Korma", fullPrice: 360, halfPrice: 220, station: "Main" },
  { outlet: "HAZRATGANJ", code: "ND505", section: "Biryani", name: "Chicken Biryani", fullPrice: 300, halfPrice: 180, station: "Sweet" },
];

async function main() {
  for (const item of items) {
    await prisma.menuItem.upsert({
      where: { company_code: { company, code: item.code } },
      update: item,
      create: { company, ...item },
    });
  }
  console.log("Rows in table:", await prisma.menuItem.count());
}

main().finally(() => prisma.$disconnect());