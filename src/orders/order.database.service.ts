import { PrismaClient } from "../generated/prisma/client";
import { Order } from "./order.types";
import { validateCreateOrder } from "./order.validation";
import { loadOrderMenu } from "./order.repository";
import { createOrder } from "./order.service";

export async function createDatabaseOrder(
  prisma: PrismaClient,
  company: string,
  outlet: string,
  input: unknown
): Promise<Order> {

  const validation = validateCreateOrder(input);

  if (!validation.valid) {
    throw new Error(validation.message);
  }

  const itemIds = validation.data.items.map(
    (item) => item.itemId
  );

  const menu = await loadOrderMenu(
    prisma,
    company,
    outlet,
    itemIds
  );

  return createOrder(validation.data, menu);
}
