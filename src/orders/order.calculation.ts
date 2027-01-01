import { OrderItem, OrderItemInput } from "./order.types";
import { resolveMenuPrice, MenuItemPrices } from "./order.pricing";
import { validateMenuAvailability, MenuAvailability } from "./order.availability";

export interface OrderMenuItem extends MenuItemPrices, MenuAvailability {}

export function calculateOrderTotal(
  items: OrderItemInput[],
  menuPrices: ReadonlyMap<string, number | OrderMenuItem>,
  at: Date = new Date()
): { items: OrderItem[]; total: number } {

  if (items.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  let total = 0;

  const calculatedItems: OrderItem[] = items.map((item) => {

    const menuItem = menuPrices.get(item.itemId);

    if (menuItem === undefined) {
      throw new Error(`Menu item not found: ${item.itemId}`);
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Quantity must be a positive integer");
    }

    const plateSize = item.plateSize === undefined ? "full" : item.plateSize;

    const menu: OrderMenuItem =
      typeof menuItem === "number"
        ? {
            fullPrice: menuItem,
            halfPrice: null,
            available: true,
            timeSlot: null
          }
        : menuItem;

    validateMenuAvailability(menu, at);

    const unitPrice = resolveMenuPrice(menu, plateSize);
    const subtotal = unitPrice * item.quantity;

    if (!Number.isSafeInteger(subtotal) ||
        !Number.isSafeInteger(total + subtotal)) {
      throw new Error("Order total exceeds allowed range");
    }

    total += subtotal;

    return {
      itemId: item.itemId,
      plateSize,
      quantity: item.quantity,
      unitPrice,
      subtotal
    };
  });

  return {
    items: calculatedItems,
    total
  };
}
