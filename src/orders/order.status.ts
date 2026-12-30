
import { OrderStatus } from "./order.types";

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served"],
  served: [],
  cancelled: [],
};

export function canUpdateOrderStatus(
  currentStatus: OrderStatus,
  newStatus: OrderStatus
): boolean {
  return allowedTransitions[currentStatus].includes(newStatus);
}
