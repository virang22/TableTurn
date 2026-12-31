import type { PrismaClient } from "../generated/prisma/client";
import type { Order } from "./order.types";
import { validateOrderStorageLimits } from "./order.storage.validation";

export interface OrderStaffContext {
  companyId: string;
  outletId: string;
  staffId: string;
}

export async function persistOrder(
  prisma: Pick<PrismaClient, "order">,
  context: OrderStaffContext,
  order: Order
) {
  if (
    !context.companyId.trim() ||
    !context.outletId.trim() ||
    !context.staffId.trim()
  ) {
    throw new Error("Staff tenant context is required");
  }

  validateOrderStorageLimits(order);

  if (order.status !== "pending") {
    throw new Error("New order must have pending status");
  }

  return prisma.order.create({
    data: {
      id: order.id,
      companyId: context.companyId,
      outletId: context.outletId,
      staffId: context.staffId,
      source: order.source,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
      items: {
        create: order.items.map((item) => ({
          itemId: item.itemId,
          plateSize: item.plateSize,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal
        }))
      }
    },
    include: {
      items: true
    }
  });
}
