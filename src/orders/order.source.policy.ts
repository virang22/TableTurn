import type { StaffRole } from "../generated/prisma/client";
import type { OrderSource } from "./order.types";

// Counter/Captain policy agreed with the team; Order Desk and customer QR
// remain closed on this authenticated staff endpoint pending confirmation.
export const orderCreationRoles: readonly StaffRole[] = [
  "CASHIER", "WAITER", "OUTLET_MANAGER"
];

export function canUseOrderSource(role: StaffRole, source: OrderSource): boolean {
  switch (source) {
    case "counter": return role === "CASHIER" || role === "OUTLET_MANAGER";
    case "captain": return role === "WAITER" || role === "OUTLET_MANAGER";
    default: return false;
  }
}
