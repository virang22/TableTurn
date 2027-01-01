import { onSale } from "../menu-rules";

export interface MenuAvailability {
  available: boolean;
  timeSlot: string | null;
}

export function validateMenuAvailability(
  item: MenuAvailability,
  at: Date = new Date()
): void {
  if (!Number.isFinite(at.getTime())) {
    throw new Error("Invalid order date");
  }

  if (!item.available) {
    throw new Error("Menu item is unavailable");
  }

  if (!onSale(item.timeSlot, at)) {
    throw new Error("Menu item is unavailable at this time");
  }
}
