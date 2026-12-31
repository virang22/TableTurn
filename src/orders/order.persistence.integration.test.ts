import { test } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../generated/prisma/client";
import { createPersistentOrder } from "./order.persistence.service";

const context = {
  companyId: "order-test-company-a",
  outletId: "order-test-outlet-a1",
  staffId: "order-test-staff-a1"
};

const validInput = {
  source: "counter",
  items: [
    { itemId: "TEST101", quantity: 2, plateSize: "full" },
    { itemId: "TEST101", quantity: 3, plateSize: "half" }
  ]
};

test("Permanent order database storage", async (t) => {
  const url = new URL(process.env.DATABASE_URL || "");

  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5433");
  assert.equal(url.pathname, "/tableturn_order_test");

  const prisma = new PrismaClient();
  const createdIds: string[] = [];

  async function save(input: unknown, ctx = context) {
    const order = await createPersistentOrder(prisma, ctx, input);
    createdIds.push(order.id);
    return order;
  }

  try {
    await t.test("Save order and order items", async () => {
      const order = await save(validInput);

      assert.equal(order.total, 1140);
      assert.equal(order.status, "pending");
      assert.equal(order.items.length, 2);
      assert.equal(order.companyId, context.companyId);
      assert.equal(order.outletId, context.outletId);
      assert.equal(order.staffId, context.staffId);

      const stored = await prisma.order.findUnique({
        where: { id: order.id },
        include: { items: true }
      });

      assert.ok(stored);
      assert.equal(stored.total, 1140);
      assert.equal(stored.items.length, 2);
    });

    await t.test("Save all four order source values", async () => {
      for (const source of [
        "counter", "captain", "table_qr", "order_desk"
      ]) {
        const order = await save({
          source,
          items: [{ itemId: "TEST101", quantity: 1 }]
        });

        assert.equal(order.source, source);
        assert.equal(order.total, 300);
      }
    });

    await t.test("Ignore client supplied prices and tenant IDs", async () => {
      const order = await save({
        source: "counter",
        companyId: "order-test-company-b",
        total: 1,
        items: [
          { itemId: "TEST101", quantity: 2, unitPrice: 1 }
        ]
      });

      assert.equal(order.total, 600);
      assert.equal(order.companyId, context.companyId);
    });

    await t.test("Use correct second company menu price", async () => {
      const order = await save({
        source: "counter",
        items: [{ itemId: "TEST101", quantity: 2 }]
      }, {
        companyId: "order-test-company-b",
        outletId: "order-test-outlet-b1",
        staffId: "order-test-staff-b1"
      });

      assert.equal(order.total, 800);
    });

    async function rejectWithoutWrite(input: unknown, ctx = context) {
      const beforeOrders = await prisma.order.count();
      const beforeItems = await prisma.orderItem.count();

      await assert.rejects(
        createPersistentOrder(prisma, ctx, input)
      );

      assert.equal(await prisma.order.count(), beforeOrders);
      assert.equal(await prisma.orderItem.count(), beforeItems);
    }

    await t.test("Reject cross-company staff", async () => {
      await rejectWithoutWrite(validInput, {
        ...context,
        staffId: "order-test-staff-b1"
      });
    });

    await t.test("Reject staff from another outlet", async () => {
      await rejectWithoutWrite(validInput, {
        ...context,
        staffId: "order-test-staff-a2"
      });
    });

    await t.test("Reject inactive staff", async () => {
      await rejectWithoutWrite(validInput, {
        ...context,
        staffId: "order-test-staff-inactive"
      });
    });

    await t.test("Reject unknown staff", async () => {
      await rejectWithoutWrite(validInput, {
        ...context,
        staffId: "unknown-staff"
      });
    });

    for (const [name, itemId] of [
      ["Cross-outlet menu", "TEST102"],
      ["Unavailable menu", "TEST103"],
      ["Unmapped legacy menu", "TEST104"],
      ["Unknown menu", "UNKNOWN"]
    ]) {
      await t.test("Reject " + name, async () => {
        await rejectWithoutWrite({
          source: "counter",
          items: [{ itemId, quantity: 1 }]
        });
      });
    }

    await t.test("Reject invalid quantity", async () => {
      await rejectWithoutWrite({
        source: "counter",
        items: [{ itemId: "TEST101", quantity: 0 }]
      });
    });

    await t.test("Reject database integer overflow", async () => {
      await rejectWithoutWrite({
        source: "counter",
        items: [{ itemId: "TEST101", quantity: 2147483647 }]
      });
    });

    await t.test("Reject mixed valid and invalid items", async () => {
      await rejectWithoutWrite({
        source: "counter",
        items: [
          { itemId: "TEST101", quantity: 1 },
          { itemId: "UNKNOWN", quantity: 1 }
        ]
      });
    });

  } finally {
    try {
      await prisma.$transaction([
        prisma.orderItem.deleteMany({
          where: { orderId: { in: createdIds } }
        }),
        prisma.order.deleteMany({
          where: { id: { in: createdIds } }
        })
      ]);
    } finally {
      await prisma.$disconnect();
    }
  }
});