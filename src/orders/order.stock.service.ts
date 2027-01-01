import type { PrismaClient } from "../generated/prisma/client";
import { validateCreateOrder } from "./order.validation";
import { createOrder } from "./order.service";
import { loadTenantOrderMenu } from "./order.tenant.repository";
import { persistOrder, type OrderStaffContext } from "./order.persistence.repository";
import { validateOrderStorageLimits, POSTGRES_INT_MAX } from "./order.storage.validation";
import { OrderApiError } from "./order.api.errors";

import { canUseOrderSource } from "./order.source.policy";
import { deductNihariSale } from "../nihari/nihari.stock.service";

// Biryani lines require a batch; explicitly configured Nihari uses the Friday portion ledger.
// Reserved fulfilment is a separate booking service transaction.
export async function createStockedOrder(prisma: PrismaClient, context: OrderStaffContext, input: unknown, now = new Date()) {
  const validation = validateCreateOrder(input);
  if (!validation.valid) throw new OrderApiError(400, validation.message);
  if (validation.data.items.length > 100) throw new OrderApiError(400, "Too many order lines");
  const rawLines = (input as { items: Array<{ batchId?: unknown }> }).items;
  const batchIds = rawLines.map(line => line.batchId);
  return prisma.$transaction(async tx => {
    const staff = await tx.staff.findFirst({
      where: { id: context.staffId, companyId: context.companyId, outletId: context.outletId,
        active: true, company: { active: true }, outlet: { active: true } },
      select: { role: true }
    });
    if (!staff) throw new OrderApiError(401, "Invalid staff context");
    if (!canUseOrderSource(staff.role, validation.data.source))
      throw new OrderApiError(403, "Order source is not permitted for this role");
    const codes = validation.data.items.map(i => i.itemId);
    const menu = await loadTenantOrderMenu(tx, context.companyId, context.outletId, codes);
    const records = await tx.menuItem.findMany({
      where: { companyId: context.companyId, outletId: context.outletId, code: { in: codes } },
      select: { id: true, code: true, nihariStockEnabled: true }
    });
    const menuRecords = new Map(records.map(r => [r.code, r]));
    let order;
    try {
      order = createOrder(validation.data, menu);
      validateOrderStorageLimits(order);
    } catch (error) {
      if (error instanceof Error && /^(Menu item not found:|Menu item is unavailable|Selected plate size is unavailable|Order total exceeds|Quantity exceeds|Unit price exceeds|Subtotal exceeds|Calculated total exceeds|Invalid plate size|Quantity must be)/.test(error.message))
        throw new OrderApiError(400, error.message);
      throw error;
    }
    const amounts = new Map<string, { menuId: number; units: number }>();
    const nihariAmounts = new Map<number, number>();
    for (let i = 0; i < order.items.length; i++) {
      const line = order.items[i];
      const record = menuRecords.get(line.itemId);
      if (!record) throw new OrderApiError(400, "Menu item is unavailable");
      const menuId = record.id;
      const batchId = batchIds[i];
      if (record.nihariStockEnabled) {
        if (batchId !== undefined) throw new OrderApiError(400, "Nihari does not use a biryani batch ID");
        if (line.plateSize !== "full") throw new OrderApiError(400, "Nihari half portion stock rule is not confirmed");
        const quantity = (nihariAmounts.get(menuId) ?? 0) + line.quantity;
        if (!Number.isSafeInteger(quantity) || quantity > POSTGRES_INT_MAX) throw new OrderApiError(400, "Nihari quantity exceeds storage limit");
        nihariAmounts.set(menuId, quantity);
        continue;
      }
      if (typeof batchId !== "string" || !batchId.trim() || batchId.length > 100)
        throw new OrderApiError(400, "An explicit batch ID is required for every line");
      const previous = amounts.get(batchId);
      if (previous && previous.menuId !== menuId) throw new OrderApiError(400, "Batch does not match menu item");
      const units = (previous?.units ?? 0) + line.quantity * (line.plateSize === "half" ? 6 : 10);
      if (!Number.isSafeInteger(units) || units > POSTGRES_INT_MAX) throw new OrderApiError(400, "Batch quantity exceeds storage limit");
      amounts.set(batchId, { menuId, units });
    }
    for (const [batchId, amount] of [...amounts].sort(([a],[b]) => a.localeCompare(b))) {
      const changed = await tx.dumBatch.updateMany({
        where: { id: batchId, companyId: context.companyId, outletId: context.outletId, menuItemId: amount.menuId,
          open: true, remainingTenths: { gte: amount.units } },
        data: { remainingTenths: { decrement: amount.units } }
      });
      if (changed.count !== 1) throw new OrderApiError(409, "Batch unavailable or insufficient stock");
    }
    for (const [menuId, portions] of [...nihariAmounts].sort(([a],[b]) => a-b)) {
      await deductNihariSale(tx, { companyId: context.companyId, outletId: context.outletId }, menuId, portions, now);
    }
    const saved = await persistOrder(tx, context, order);
    if (amounts.size) await tx.orderBatchAllocation.createMany({
      data: [...amounts].map(([batchId, amount]) => ({
        companyId: context.companyId, outletId: context.outletId, orderId: saved.id, batchId, unitsTenths: amount.units
      }))
    });
    return saved;
  }, { isolationLevel: "Serializable" });
}
