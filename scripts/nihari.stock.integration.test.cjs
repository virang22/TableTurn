"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("../dist/generated/prisma/client");
const { indiaServiceDate, createNihariPlan, holdNihariPortions, deductNihariSale,
  releaseNihariHold, fulfilNihariHold } = require("../dist/nihari/nihari.stock.service");
const { createStockedOrder } = require("../dist/orders/order.stock.service");
const url = new URL(process.env.DATABASE_URL || "postgresql://invalid/invalid");
assert.ok(["postgres:", "postgresql:"].includes(url.protocol) &&
  ["127.0.0.1", "localhost"].includes(url.hostname) && url.port === "5433" &&
  url.pathname === "/tableturn_order_test" && !url.search && !url.hash,
  "Only isolated local order test database is permitted");

test("India Friday date is independent of UTC date", () => {
  assert.equal(indiaServiceDate(new Date("2030-01-03T18:30:00Z")).toISOString(), "2030-01-04T00:00:00.000Z");
  assert.equal(indiaServiceDate(new Date("2030-01-04T18:30:00Z")).toISOString(), "2030-01-05T00:00:00.000Z");
});
test("CR-001 Nihari stock reservation and ordinary order integration", { timeout: 90000 }, async t => {
  const db = new PrismaClient(), prefix = "N_" + randomUUID();
  const companyIds = [];
  const early = new Date("2029-12-28T08:00:00Z");
  const friday = new Date("2030-01-04T04:00:00Z");
  const bookedAt = new Date("2030-01-04T05:00:00Z");
  const tx = fn => db.$transaction(fn, { isolationLevel: "Serializable" });
  const conflict = error => error.status === 409 || error.code === "P2034";
  try {
    async function company(label) {
      const c = await db.company.create({ data: { code: prefix + label, name: "Nihari test" } });
      companyIds.push(c.id);
      const outlet = await db.outlet.create({ data: { companyId: c.id, code: "MAIN", name: "Test" } });
      return { company: c, outlet, scope: { companyId: c.id, outletId: outlet.id } };
    }
    const a = await company("A"), b = await company("B"), scope = a.scope;
    const staff = await db.staff.create({ data: { ...scope, name: "Cashier", credentialId: "CASHIER", passwordHash: "unused test fixture", role: "CASHIER", active: true } });
    const otherOutlet = await db.outlet.create({ data: { companyId: a.company.id, code: "OTHER", name: "Other" } });
    const otherScope = { companyId: a.company.id, outletId: otherOutlet.id };
    const item = await db.menuItem.create({ data: {
      ...scope, company: a.company.code, outlet: a.outlet.code, code: "NIHARI-TEST", name: "Test nihari",
      section: "Test", station: "TEST", fullPrice: 100, halfPrice: 60, available: true, nihariStockEnabled: true
    } });
    const ctx = { ...scope, staffId: staff.id };
    const sale = (quantity, plateSize = "full", extra = {}) => createStockedOrder(db, ctx, {
      source: "counter", items: [{ itemId: item.code, quantity, plateSize, ...extra }]
    }, friday);
    let plan, hold;
    const balance = async () => {
      const s = await db.nihariStock.findUniqueOrThrow({ where: { id: plan.id } });
      assert.equal(s.plannedPortions, s.availablePortions + s.reservedPortions + s.soldPortions);
      return [s.availablePortions, s.reservedPortions, s.soldPortions];
    };
    const reserve = (ref, portions, at = bookedAt) => tx(x => holdNihariPortions(x, scope, item.id, ref, at, portions, early));
    await t.test("No unplanned sale; invalid dates, quantity and cross-tenant plans rejected", async () => {
      await assert.rejects(() => sale(1), conflict);
      await assert.rejects(() => tx(x => createNihariPlan(x, scope, item.id, new Date("2030-01-05T05:00:00Z"), 20, early)), e => e.status === 400);
      await assert.rejects(() => tx(x => createNihariPlan(x, scope, item.id, friday, 0, early)), e => e.status === 400);
      await assert.rejects(() => tx(x => createNihariPlan(x, b.scope, item.id, friday, 20, early)), e => e.status === 404);
      plan = await tx(x => createNihariPlan(x, scope, item.id, friday, 20, early));
      assert.deepEqual(await balance(), [20,0,0]);
    });
    assert.ok(plan);
    await t.test("Future Friday booking holds fixed portions; duplicate and oversized holds roll back", async () => {
      hold = await reserve("BOOK-1", 8);
      assert.deepEqual(await balance(), [12,8,0]);
      await assert.rejects(() => reserve("BOOK-1", 2), e => e.code === "P2002");
      await assert.rejects(() => reserve("BOOK-2", 13), conflict);
      await assert.rejects(() => reserve("BOOK-3", 0), e => e.status === 400);
      assert.deepEqual(await balance(), [12,8,0]);
    });
    assert.ok(hold);
    await t.test("Counter order persists server price and consumes only unreserved portions", async () => {
      const order = await sale(6);
      assert.equal(order.total, 600);
      assert.equal(order.staffId, staff.id);
      assert.deepEqual(await balance(), [6,8,6]);
      await assert.rejects(() => sale(7), conflict);
      await assert.rejects(() => sale(1,"half"), e => e.status === 400);
      await assert.rejects(() => sale(1,"full",{ batchId: randomUUID() }), e => e.status === 400);
      assert.deepEqual(await balance(), [6,8,6]);
    });
    await t.test("Cross-company and cross-outlet hold release denied; no-show cutoff enforced", async () => {
      await assert.rejects(() => tx(x => releaseNihariHold(x, b.scope, hold.id, "CANCELLED", friday)), e => e.status === 404);
      await assert.rejects(() => tx(x => releaseNihariHold(x, otherScope, hold.id, "CANCELLED", friday)), e => e.status === 404);
      await assert.rejects(() => tx(x => releaseNihariHold(x, scope, hold.id, "NO_SHOW", new Date(bookedAt.getTime()+29*60000+59999))), conflict);
      assert.deepEqual(await balance(), [6,8,6]);
    });
    await t.test("Cancellation releases portions immediately without double-releasing", async () => {
      await tx(x => releaseNihariHold(x, scope, hold.id, "CANCELLED", friday));
      assert.deepEqual(await balance(), [14,0,6]);
      await assert.rejects(() => tx(x => releaseNihariHold(x, scope, hold.id, "CANCELLED", friday)), conflict);
      assert.deepEqual(await balance(), [14,0,6]);
    });
    await t.test("No-show releases at precisely thirty minutes; fulfilment does not double-count", async () => {
      const noShow = await reserve("BOOK-4", 3);
      await tx(x => releaseNihariHold(x, scope, noShow.id, "NO_SHOW", new Date(bookedAt.getTime()+30*60000)));
      const arrived = await reserve("BOOK-5", 4);
      assert.deepEqual(await balance(), [10,4,6]);
      await tx(x => fulfilNihariHold(x, scope, arrived.id, bookedAt));
      assert.deepEqual(await balance(), [10,0,10]);
      await assert.rejects(() => tx(x => fulfilNihariHold(x, scope, arrived.id, bookedAt)), conflict);
    });
    await t.test("Simultaneous reservation and counter sale cannot oversell", async () => {
      const contenders = await Promise.allSettled([reserve("BOOK-RACE", 8), sale(8)]);
      assert.equal(contenders.filter(x => x.status === "fulfilled").length, 1);
      assert.ok(conflict(contenders.find(x => x.status === "rejected").reason));
      const [available] = await balance(); assert.equal(available, 2);
    });
    await t.test("Stock change rolls back if caller's transaction fails", async () => {
      const before = await balance();
      await assert.rejects(() => tx(async x => {
        await deductNihariSale(x, scope, item.id, 1, friday);
        throw new Error("simulate order persistence failure");
      }), /simulate order persistence failure/);
      assert.deepEqual(await balance(), before);
    });
  } finally {
    try {
      const where = { companyId: { in: companyIds } };
      if (companyIds.length) await db.$transaction(async x => {
        await x.nihariHold.deleteMany({ where });
        await x.nihariStock.deleteMany({ where });
        await x.orderBatchAllocation.deleteMany({ where });
        await x.orderItem.deleteMany({ where: { order: where } });
        await x.order.deleteMany({ where });
        await x.dumBatch.deleteMany({ where });
        await x.menuItem.deleteMany({ where });
        await x.staffSession.deleteMany({ where: { staff: where } });
        await x.staff.deleteMany({ where });
        await x.outlet.deleteMany({ where });
        await x.company.deleteMany({ where: { id: { in: companyIds } } });
      });
    } finally { await db.$disconnect(); }
  }
});
