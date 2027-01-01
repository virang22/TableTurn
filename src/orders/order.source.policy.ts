import type { StaffRole } from "../generated/prisma/client";
import type { OrderSource } from "./order.types";

// Counter/Captain agreed with the team; Order Desk permissions are a
// team-approved assumption recorded in DECISIONS.md. Customer QR remains closed.
export const orderCreationRoles: readonly StaffRole[] = [
  "CASHIER", "WAITER", "OUTLET_MANAGER"
];

export function canUseOrderSource(role: StaffRole, source: OrderSource): boolean {
  switch (source) {
    case "counter":
    case "order_desk": return role === "CASHIER" || role === "OUTLET_MANAGER";
    case "captain": return role === "WAITER" || role === "OUTLET_MANAGER";
    default: return false;
  }
}
