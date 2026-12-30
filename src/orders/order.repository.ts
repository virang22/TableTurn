import { PrismaClient } from "../generated/prisma/client";
import { OrderMenuItem } from "./order.calculation";

export async function loadOrderMenu(
  prisma: PrismaClient,
  company: string,
  outlet: string,
  itemIds: string[]
): Promise<Map<string, OrderMenuItem>> {

  if (!company.trim() || !outlet.trim()) {
    throw new Error("Company and outlet are required");
  }

  const uniqueIds = [...new Set(itemIds)];

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const records = await prisma.menuItem.findMany({
    where: {
      company,
      outlet,
      code: {
        in: uniqueIds
      }
    },
    select: {
      code: true,
      fullPrice: true,
      halfPrice: true,
      available: true,
      timeSlot: true
    }
  });

  return new Map(
    records.map((record) => [
      record.code,
      {
        fullPrice: record.fullPrice,
        halfPrice: record.halfPrice,
        available: record.available,
        timeSlot: record.timeSlot
      }
    ])
  );
}
