import type { PrismaClient } from "../generated/prisma/client";
import { validateCreateOrder } from "./order.validation";
import { createOrder } from "./order.service";
import { loadTenantOrderMenu } from "./order.tenant.repository";
import {
  persistOrder,
  type OrderStaffContext
} from "./order.persistence.repository";

export async function createPersistentOrder(
  prisma: PrismaClient,
  context: OrderStaffContext,
  input: unknown
) {
  const validation = validateCreateOrder(input);

  if (!validation.valid) {
    throw new Error(validation.message);
  }

  return prisma.$transaction(async (tx) => {
    const staff = await tx.staff.findFirst({
      where: {
        id: context.staffId,
        companyId: context.companyId,
        outletId: context.outletId,
        active: true,
        company: { active: true },
        outlet: { active: true }
      },
      select: {
        id: true
      }
    });

    if (!staff) {
      throw new Error("Invalid staff context");
    }

    const itemIds = validation.data.items.map(
      (item) => item.itemId
    );

    const menu = await loadTenantOrderMenu(
      tx,
      context.companyId,
      context.outletId,
      itemIds
    );

    const order = createOrder(validation.data, menu);

    return persistOrder(tx, context, order);
  }, {
    isolationLevel: "Serializable"
  });
}
