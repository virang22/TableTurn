import type { Order } from "./order.types";

export const POSTGRES_INT_MAX = 2147483647;

export function validateOrderStorageLimits(order: Order): void {
  function check(value: number, field: string, minimum = 0): void {
    if (
      !Number.isSafeInteger(value) ||
      value < minimum ||
      value > POSTGRES_INT_MAX
    ) {
      throw new Error(`${field} exceeds database limits`);
    }
  }

  check(order.total, "Order total");

  if (order.items.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  let calculatedTotal = 0;

  for (const item of order.items) {
    check(item.quantity, "Quantity", 1);
    check(item.unitPrice, "Unit price");
    check(item.subtotal, "Subtotal");

    if (item.subtotal !== item.quantity * item.unitPrice) {
      throw new Error("Invalid item subtotal");
    }

    calculatedTotal += item.subtotal;
    check(calculatedTotal, "Calculated total");
  }

  if (calculatedTotal !== order.total) {
    throw new Error("Order total does not match item subtotals");
  }
}
