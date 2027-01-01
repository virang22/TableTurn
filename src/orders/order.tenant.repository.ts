import type { PrismaClient } from "../generated/prisma/client";
import type { OrderMenuItem } from "./order.calculation";

export async function loadTenantOrderMenu(
  prisma: Pick<PrismaClient, "menuItem">,
  companyId: string,
  outletId: string,
  itemIds: string[]
): Promise<Map<string, OrderMenuItem>> {
  if (!companyId.trim() || !outletId.trim()) {
    throw new Error("Tenant context is required");
  }

  const uniqueIds = [...new Set(itemIds)];

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const records = await prisma.menuItem.findMany({
    where: {
      companyId,
      outletId,
      code: {
        in: uniqueIds
      },
      tenantCompany: {
        active: true
      },
      tenantOutlet: {
        active: true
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
