
import { CreateOrderInput, OrderSource } from "./order.types";

const allowedSources: OrderSource[] = [
  "counter",
  "captain",
  "table_qr",
  "order_desk",
];

export function validateCreateOrder(
  input: unknown
): { valid: true; data: CreateOrderInput } | { valid: false; message: string } {

  if (!input || typeof input !== "object") {
    return { valid: false, message: "Invalid order data" };
  }

  const order = input as Record<string, unknown>;

  if (
    typeof order.source !== "string" ||
    !allowedSources.includes(order.source as OrderSource)
  ) {
    return { valid: false, message: "Invalid order source" };
  }

  if (!Array.isArray(order.items) || order.items.length === 0) {
    return { valid: false, message: "Order must contain at least one item" };
  }

  for (const item of order.items) {
    if (!item || typeof item !== "object") {
      return { valid: false, message: "Invalid order item" };
    }

    const orderItem = item as Record<string, unknown>;

    if (
      orderItem.plateSize !== undefined &&
      orderItem.plateSize !== "full" &&
      orderItem.plateSize !== "half"
    ) {
      return { valid: false, message: "Invalid plate size" };
    }

    if (
      typeof orderItem.itemId !== "string" ||
      orderItem.itemId.trim() === ""
    ) {
      return { valid: false, message: "Invalid item ID" };
    }

    if (
      typeof orderItem.quantity !== "number" ||
      !Number.isSafeInteger(orderItem.quantity) ||
      orderItem.quantity <= 0
    ) {
      return { valid: false, message: "Quantity must be a positive integer" };
    }
  }

  return {
    valid: true,
    data: {
      source: order.source as OrderSource,
      items: order.items as CreateOrderInput["items"],
    },
  };
}
