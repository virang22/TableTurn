import { test } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../generated/prisma/client";
import { createDatabaseOrder } from "./order.database.service";

const company = "TEST_COMPANY";
const outlet = "TEST_OUTLET";

function mockPrisma(): PrismaClient {
  const records = [
    {
      company,
      outlet,
      code: "TEST001",
      fullPrice: 300,
      halfPrice: 180,
      available: true,
      timeSlot: null
    },
    {
      company,
      outlet,
      code: "TEST002",
      fullPrice: 380,
      halfPrice: null,
      available: false,
      timeSlot: null
    }
  ];

  return {
    menuItem: {
      findMany: async (args: {
        where: {
          company: string;
          outlet: string;
          code: { in: string[] };
        };
      }) => records.filter(record =>
        record.company === args.where.company &&
        record.outlet === args.where.outlet &&
        args.where.code.in.includes(record.code)
      )
    }
  } as unknown as PrismaClient;
}

test("Create order using database menu prices", async () => {
  const order = await createDatabaseOrder(
    mockPrisma(), company, outlet,
    {
      source: "counter",
      items: [{ itemId: "TEST001", quantity: 2 }]
    }
  );
  assert.equal(order.total, 600);
});

test("Calculate database half plate price", async () => {
  const order = await createDatabaseOrder(
    mockPrisma(), company, outlet,
    {
      source: "counter",
      items: [
        { itemId: "TEST001", quantity: 2, plateSize: "half" }
      ]
    }
  );
  assert.equal(order.total, 360);
});

test("Reject cross-outlet menu lookup", async () => {
  await assert.rejects(
    () => createDatabaseOrder(
      mockPrisma(), company, "OTHER_OUTLET",
      {
        source: "counter",
        items: [{ itemId: "TEST001", quantity: 1 }]
      }
    ),
    /Menu item not found/
  );
});

test("Reject cross-company menu lookup", async () => {
  await assert.rejects(
    () => createDatabaseOrder(
      mockPrisma(), "OTHER_COMPANY", outlet,
      {
        source: "counter",
        items: [{ itemId: "TEST001", quantity: 1 }]
      }
    ),
    /Menu item not found/
  );
});

test("Reject unavailable database menu item", async () => {
  await assert.rejects(
    () => createDatabaseOrder(
      mockPrisma(), company, outlet,
      {
        source: "counter",
        items: [{ itemId: "TEST002", quantity: 1 }]
      }
    ),
    /Menu item is unavailable/
  );
});

test("Ignore client supplied database order prices", async () => {
  const order = await createDatabaseOrder(
    mockPrisma(), company, outlet,
    {
      source: "counter",
      total: 1,
      items: [{
        itemId: "TEST001",
        quantity: 2,
        unitPrice: 1
      }]
    }
  );
  assert.equal(order.total, 600);
});

test("Reject invalid input before database lookup", async () => {
  let called = false;

  const prisma = {
    menuItem: {
      findMany: async () => {
        called = true;
        return [];
      }
    }
  } as unknown as PrismaClient;

  await assert.rejects(
    () => createDatabaseOrder(
      prisma, company, outlet,
      {
        source: "counter",
        items: [{ itemId: "TEST001", quantity: -1 }]
      }
    ),
    /Quantity must be a positive integer/
  );

  assert.equal(called, false);
});
