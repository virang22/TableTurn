import { test } from "node:test";
import assert from "node:assert/strict";
import type { Order } from "./order.types";
import {
  POSTGRES_INT_MAX,
  validateOrderStorageLimits
} from "./order.storage.validation";

function sampleOrder(): Order {
  return {
    id: "test-order",
    source: "counter",
    status: "pending",
    createdAt: new Date(),
    total: 600,
    items: [
      {
        itemId: "ND505",
        plateSize: "full",
        quantity: 2,
        unitPrice: 300,
        subtotal: 600
      }
    ]
  };
}

test("Accept valid order storage values", () => {
  assert.doesNotThrow(() =>
    validateOrderStorageLimits(sampleOrder())
  );
});

test("Reject quantity above PostgreSQL integer limit", () => {
  const order = sampleOrder();
  order.items[0].quantity = POSTGRES_INT_MAX + 1;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject unit price above database limit", () => {
  const order = sampleOrder();
  order.items[0].unitPrice = POSTGRES_INT_MAX + 1;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject subtotal above database limit", () => {
  const order = sampleOrder();
  order.items[0].subtotal = POSTGRES_INT_MAX + 1;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject total above database limit", () => {
  const order = sampleOrder();
  order.total = POSTGRES_INT_MAX + 1;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject negative unit price", () => {
  const order = sampleOrder();
  order.items[0].unitPrice = -1;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject zero quantity", () => {
  const order = sampleOrder();
  order.items[0].quantity = 0;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject incorrect subtotal", () => {
  const order = sampleOrder();
  order.items[0].subtotal = 500;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject incorrect order total", () => {
  const order = sampleOrder();
  order.total = 500;
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Reject empty order", () => {
  const order = sampleOrder();
  order.items = [];
  assert.throws(() => validateOrderStorageLimits(order));
});

test("Accept maximum valid database integer", () => {
  const order = sampleOrder();
  order.items[0].quantity = 1;
  order.items[0].unitPrice = POSTGRES_INT_MAX;
  order.items[0].subtotal = POSTGRES_INT_MAX;
  order.total = POSTGRES_INT_MAX;
  assert.doesNotThrow(() => validateOrderStorageLimits(order));
});

test("Reject combined subtotals exceeding database limit", () => {
  const order = sampleOrder();
  order.items = [
    {
      itemId: "ND505",
      plateSize: "full",
      quantity: 1,
      unitPrice: POSTGRES_INT_MAX,
      subtotal: POSTGRES_INT_MAX
    },
    {
      itemId: "ND506",
      plateSize: "full",
      quantity: 1,
      unitPrice: 1,
      subtotal: 1
    }
  ];
  order.total = POSTGRES_INT_MAX;
  assert.throws(() => validateOrderStorageLimits(order));
});
