
import { OrderItem, OrderItemInput } from "./order.types";

export function calculateOrderTotal(
  items: OrderItemInput[],
  menuPrices: ReadonlyMap<string, number>
): { items: OrderItem[]; total: number } {

  if (items.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  let total = 0;

  const calculatedItems: OrderItem[] = items.map((item) => {

    const unitPrice = menuPrices.get(item.itemId);

    if (unitPrice === undefined) {
      throw new Error(`Menu item not found: ${item.itemId}`);
    }

    if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) {
      throw new Error(`Invalid price for item: ${item.itemId}`);
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Quantity must be a positive integer");
    }

    const subtotal = unitPrice * item.quantity;

    if (!Number.isSafeInteger(subtotal) ||
        !Number.isSafeInteger(total + subtotal)) {
      throw new Error("Order total exceeds allowed range");
    }

    total += subtotal;

    return {
      itemId: item.itemId,
      quantity: item.quantity,
      unitPrice,
      subtotal,
    };
  });

  return {
    items: calculatedItems,
    total,
  };
}
