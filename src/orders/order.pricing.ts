export type PlateSize = "full" | "half";

export interface MenuItemPrices {
  fullPrice: number | null;
  halfPrice: number | null;
}

export function resolveMenuPrice(
  prices: MenuItemPrices,
  plateSize: PlateSize
): number {
  if (plateSize !== "full" && plateSize !== "half") {
    throw new Error("Invalid plate size");
  }

  const price =
    plateSize === "full"
      ? prices.fullPrice
      : prices.halfPrice;

  if (price === null) {
    throw new Error("Selected plate size is unavailable");
  }

  if (!Number.isSafeInteger(price) || price < 0) {
    throw new Error("Invalid menu price");
  }

  return price;
}
