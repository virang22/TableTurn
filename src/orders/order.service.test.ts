
import { test } from "node:test";
import assert from "node:assert/strict";
import { createOrder } from "./order.service";

const menuPrices = new Map<string, number>([
  ["ND505", 300],
  ["ND523", 360],
  ["ND536", 60],
]);

test("Create order successfully", () => {
  const order = createOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 2 }],
  }, menuPrices);

  assert.equal(order.total, 600);
  assert.equal(order.source, "counter");
});

test("New order has pending status", () => {
  const order = createOrder({
    source: "captain",
    items: [{ itemId: "ND523", quantity: 1 }],
  }, menuPrices);

  assert.equal(order.status, "pending");
});

test("Generate unique order IDs", () => {
  const input = {
    source: "counter",
    items: [{ itemId: "ND505", quantity: 1 }],
  };

  const first = createOrder(input, menuPrices);
  const second = createOrder(input, menuPrices);

  assert.notEqual(first.id, second.id);
});

test("Order contains creation date", () => {
  const order = createOrder({
    source: "table_qr",
    items: [{ itemId: "ND536", quantity: 2 }],
  }, menuPrices);

  assert.ok(order.createdAt instanceof Date);
});

test("Create orders from all four sources", () => {
  const sources = [
    "counter",
    "captain",
    "table_qr",
    "order_desk",
  ];

  for (const source of sources) {
    const order = createOrder({
      source,
      items: [{ itemId: "ND505", quantity: 1 }],
    }, menuPrices);

    assert.equal(order.source, source);
  }
});

test("Reject invalid order source", () => {
  assert.throws(() => createOrder({
    source: "invalid",
    items: [{ itemId: "ND505", quantity: 1 }],
  }, menuPrices), /Invalid order source/);
});

test("Reject unknown menu item", () => {
  assert.throws(() => createOrder({
    source: "counter",
    items: [{ itemId: "UNKNOWN", quantity: 1 }],
  }, menuPrices), /Menu item not found/);
});

test("Ignore client supplied prices and totals", () => {
  const order = createOrder({
    source: "counter",
    total: 1,
    items: [{
      itemId: "ND505",
      quantity: 2,
      unitPrice: 1,
      subtotal: 2,
    }],
  }, menuPrices);

  assert.equal(order.total, 600);
  assert.equal(order.items[0]!.unitPrice, 300);
  assert.equal(order.items[0]!.subtotal, 600);
});
