
import { randomUUID } from "node:crypto";
import { Order } from "./order.types";
import { validateCreateOrder } from "./order.validation";
import { calculateOrderTotal, OrderMenuItem } from "./order.calculation";

export function createOrder(
  input: unknown,
  menuPrices: ReadonlyMap<string, number | OrderMenuItem>
): Order {

  const validation = validateCreateOrder(input);

  if (!validation.valid) {
    throw new Error(validation.message);
  }

  const calculatedOrder = calculateOrderTotal(
    validation.data.items,
    menuPrices
  );

  const order: Order = {
    id: randomUUID(),
    source: validation.data.source,
    items: calculatedOrder.items,
    total: calculatedOrder.total,
    status: "pending",
    createdAt: new Date(),
  };

  return order;
}
