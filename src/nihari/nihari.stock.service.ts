import type { Prisma } from "../generated/prisma/client";
import { onSale } from "../menu-rules";
import { OrderApiError } from "../orders/order.api.errors";

type Tx = Prisma.TransactionClient;
export interface NihariScope { companyId: string; outletId: string }
const MAX = 2147483647;
const INDIA = "Asia/Kolkata";
function fail(status: number, message: string): never { throw new OrderApiError(status, message); }
function positive(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > MAX) fail(400, "Invalid Nihari portion quantity");
}
function validDate(value: Date) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) fail(400, "Invalid service date");
}
/** UTC midnight representing the India calendar date, not a UTC service day. */
export function indiaServiceDate(at: Date): Date {
  validDate(at);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: INDIA, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(at);
  const get = (type: string) => parts.find(part => part.type === type)?.value;
  return new Date(get("year") + "-" + get("month") + "-" + get("day") + "T00:00:00.000Z");
}
function friday(at: Date) {
  const day = indiaServiceDate(at);
  if (day.getUTCDay() !== 5) fail(400, "Nihari reservation requires Friday service");
  return day;
}
function reference(ref: string) {
  if (typeof ref !== "string" || !ref.trim() || ref.length > 128 || ref !== ref.trim()) fail(400, "Invalid booking reference");
}
async function menu(tx: Tx, scope: NihariScope, menuItemId: number) {
  const item = await tx.menuItem.findFirst({
    where: { companyId: scope.companyId, outletId: scope.outletId, id: menuItemId, nihariStockEnabled: true, available: true,
      tenantCompany: { active: true }, tenantOutlet: { active: true } },
    select: { timeSlot: true }
  });
  if (!item) fail(404, "Nihari menu item not found");
  return item;
}
async function dayStock(tx: Tx, scope: NihariScope, menuItemId: number, serviceDate: Date) {
  const stock = await tx.nihariStock.findFirst({ where: { companyId: scope.companyId, outletId: scope.outletId, menuItemId, serviceDate } });
  if (!stock) fail(409, "Nihari capacity is not planned for this date");
  return stock;
}
// Every caller must be inside one transaction; do not catch a failure and commit.
export async function createNihariPlan(tx: Tx, scope: NihariScope, menuItemId: number, serviceAt: Date,
  plannedPortions: number, now = new Date()) {
  positive(plannedPortions);
  validDate(now);
  const serviceDate = friday(serviceAt);
  if (serviceDate < indiaServiceDate(now)) fail(400, "Cannot plan past Nihari stock");
  await menu(tx, scope, menuItemId);
  return tx.nihariStock.create({ data: { companyId: scope.companyId, outletId: scope.outletId, menuItemId, serviceDate, plannedPortions,
    availablePortions: plannedPortions } });
}

export async function holdNihariPortions(tx: Tx, scope: NihariScope, menuItemId: number,
  bookingRef: string, bookedAt: Date, portions: number, now = new Date()) {
  positive(portions); reference(bookingRef); validDate(now);
  const serviceDate = friday(bookedAt);
  if (bookedAt <= now) fail(400, "Booking time must be in the future");
  const item = await menu(tx, scope, menuItemId);
  if (!onSale(item.timeSlot, bookedAt)) fail(400, "Nihari is outside the menu sale window");
  const stock = await dayStock(tx, scope, menuItemId, serviceDate);
  const changed = await tx.nihariStock.updateMany({
    where: { companyId: scope.companyId, outletId: scope.outletId, id: stock.id, availablePortions: { gte: portions } },
    data: { availablePortions: { decrement: portions }, reservedPortions: { increment: portions } }
  });
  if (changed.count !== 1) fail(409, "Insufficient unreserved Nihari portions");
  // Uniqueness rejects duplicated booking references for a stock/menu item; entire transaction rolls back.
  return tx.nihariHold.create({ data: { companyId: scope.companyId, outletId: scope.outletId, stockId: stock.id, menuItemId, bookingRef, bookedAt, portions } });
}

export async function deductNihariSale(tx: Tx, scope: NihariScope, menuItemId: number,
  portions: number, now = new Date()) {
  positive(portions);
  const serviceDate = friday(now);
  const item = await menu(tx, scope, menuItemId);
  if (!onSale(item.timeSlot, now)) fail(400, "Nihari is outside the menu sale window");
  const stock = await dayStock(tx, scope, menuItemId, serviceDate);
  const changed = await tx.nihariStock.updateMany({
    where: { companyId: scope.companyId, outletId: scope.outletId, id: stock.id, availablePortions: { gte: portions } },
    data: { availablePortions: { decrement: portions }, soldPortions: { increment: portions } }
  });
  if (changed.count !== 1) fail(409, "Insufficient unreserved Nihari portions");
}

type Finish = "CANCELLED" | "NO_SHOW" | "FULFILLED";
async function finishHold(tx: Tx, scope: NihariScope, holdId: string, action: Finish, now: Date) {
  validDate(now);
  const hold = await tx.nihariHold.findFirst({ where: { companyId: scope.companyId, outletId: scope.outletId, id: holdId }, include: { stock: true } });
  if (!hold) fail(404, "Nihari hold not found");
  if (hold.status !== "HELD") fail(409, "Nihari hold is already closed");
  if (action === "NO_SHOW" && now.getTime() < hold.bookedAt.getTime() + 30 * 60 * 1000)
    fail(409, "No-show release is not yet allowed");
  if (action === "FULFILLED" && indiaServiceDate(now).getTime() !== hold.stock.serviceDate.getTime())
    fail(409, "Cannot fulfil outside the booked Friday");
  const updated = await tx.nihariHold.updateMany({
    where: { companyId: scope.companyId, outletId: scope.outletId, id: hold.id, status: "HELD" }, data: { status: action, closedAt: now }
  });
  if (updated.count !== 1) fail(409, "Nihari hold is already closed");
  const changed = await tx.nihariStock.updateMany({
    where: { companyId: scope.companyId, outletId: scope.outletId, id: hold.stockId, reservedPortions: { gte: hold.portions } },
    data: action === "FULFILLED"
      ? { reservedPortions: { decrement: hold.portions }, soldPortions: { increment: hold.portions } }
      : { reservedPortions: { decrement: hold.portions }, availablePortions: { increment: hold.portions } }
  });
  if (changed.count !== 1) fail(409, "Nihari stock conflict");
}
// The trusted booking service must record cancellation/confirm actual no-show in the same transaction.
export function releaseNihariHold(tx: Tx, scope: NihariScope, holdId: string,
  reason: "CANCELLED" | "NO_SHOW", now = new Date()) {
  if (reason !== "CANCELLED" && reason !== "NO_SHOW") fail(400, "Invalid release reason");
  return finishHold(tx, scope, holdId, reason, now);
}
// Only call after confirming arrival and alongside the corresponding reserved order/booking update.
// This handles the complete hold, not partial claims (open client decision).
export function fulfilNihariHold(tx: Tx, scope: NihariScope, holdId: string, now = new Date()) {
  return finishHold(tx, scope, holdId, "FULFILLED", now);
}
