import type { PrismaClient, StaffRole } from "../generated/prisma/client";
import type { OrderStatus, OrderSource } from "./order.types";
import type { OrderStaffContext } from "./order.persistence.repository";
import { canUpdateOrderStatus } from "./order.status";
import { OrderApiError } from "./order.api.errors";

const validStatuses: readonly OrderStatus[] = [
  "pending", "preparing", "ready", "served", "cancelled"
];

// Proposed local-only access policy; final staff access rules are not approved.
export const localStatusRoles: readonly StaffRole[] = [
  "KITCHEN", "WAITER", "CASHIER", "BANQUET_DESK"
];
const creatorRole: Partial<Record<OrderSource, StaffRole>> = {
  counter: "CASHIER", captain: "WAITER", order_desk: "BANQUET_DESK"
};

export function parseStatusUpdate(input: unknown): OrderStatus {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new OrderApiError(400, "Invalid status update");
  }
  const status = (input as Record<string, unknown>).status;
  if (typeof status !== "string" || !validStatuses.includes(status as OrderStatus)) {
    throw new OrderApiError(400, "Invalid order status");
  }
  return status as OrderStatus;
}

export async function updatePersistentOrderStatus(
  prisma: PrismaClient,
  context: OrderStaffContext,
  orderId: unknown,
  input: unknown
) {
  if (typeof orderId !== "string" || !orderId.trim() || orderId.length > 100) {
    throw new OrderApiError(400, "Invalid order ID");
  }
  const nextStatus = parseStatusUpdate(input);

  return prisma.$transaction(async tx => {
    const staff = await tx.staff.findFirst({
      where: {
        id: context.staffId, companyId: context.companyId,
        outletId: context.outletId, active: true,
        company: { active: true }, outlet: { active: true }
      },
      select: { role: true }
    });

    if (!staff) throw new OrderApiError(401, "Invalid staff context");
    if (!localStatusRoles.includes(staff.role)) {
      throw new OrderApiError(403, "Status update access denied");
    }

    const scope = { id: orderId, companyId: context.companyId, outletId: context.outletId };
    const existing = await tx.order.findFirst({
      where: scope,
      select: { status: true, staffId: true, source: true }
    });
    if (!existing) throw new OrderApiError(404, "Order not found");

    if (!canUpdateOrderStatus(existing.status, nextStatus)) {
      throw new OrderApiError(409, "Illegal order status transition");
    }

    // Kitchen prepares/marks ready; waiter serves; the original order-entry staff
    // member may cancel their own order, if the existing lifecycle allows it.
    // No automatic stock return is assumed for ordinary biryani cancellations.
    const permitted =
      ((nextStatus === "preparing" || nextStatus === "ready") && staff.role === "KITCHEN") ||
      (nextStatus === "served" && staff.role === "WAITER") ||
      (nextStatus === "cancelled" && existing.staffId === context.staffId &&
        creatorRole[existing.source] === staff.role);

    if (!permitted) throw new OrderApiError(403, "Status transition access denied");

    const updated = await tx.order.updateMany({
      where: { ...scope, status: existing.status },
      data: { status: nextStatus }
    });
    if (updated.count !== 1) {
      throw new OrderApiError(409, "Concurrent order conflict; retry");
    }

    const result = await tx.order.findFirst({
      where: scope,
      select: { id: true, status: true, updatedAt: true }
    });
    if (!result) throw new Error("Updated order missing");
    return result;
  }, { isolationLevel: "Serializable" });
}
