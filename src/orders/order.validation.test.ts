import { test } from "node:test";
import assert from "node:assert/strict";
import { validateCreateOrder } from "./order.validation";

test("Accept valid orders from all four sources", () => {
  const sources = [
    "counter",
    "captain",
    "table_qr",
    "order_desk",
  ];

  for (const source of sources) {
    const result = validateCreateOrder({
      source,
      items: [{ itemId: "ND505", quantity: 2 }],
    });

    assert.equal(result.valid, true);
  }
});

test("Reject invalid order source", () => {
  const result = validateCreateOrder({
    source: "invalid",
    items: [{ itemId: "ND505", quantity: 2 }],
  });

  assert.equal(result.valid, false);
});

test("Reject empty order items", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [],
  });

  assert.equal(result.valid, false);
});

test("Reject negative quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: -2 }],
  });

  assert.equal(result.valid, false);
});

test("Reject zero quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 0 }],
  });

  assert.equal(result.valid, false);
});

test("Reject decimal quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 1.5 }],
  });

  assert.equal(result.valid, false);
});

test("Reject empty item ID", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "", quantity: 2 }],
  });

  assert.equal(result.valid, false);
});

test("Reject invalid order data", () => {
  const result = validateCreateOrder(null);

  assert.equal(result.valid, false);
});
test("Reject unsafe integer quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: Number.MAX_SAFE_INTEGER + 1 }],
  });

  assert.equal(result.valid, false);
});

test("Reject infinite quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: Infinity }],
  });

  assert.equal(result.valid, false);
});

test("Reject string quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: "2" }],
  });

  assert.equal(result.valid, false);
});

test("Reject NaN quantity", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: NaN }],
  });

  assert.equal(result.valid, false);
});

test("Accept full plate selection", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 2, plateSize: "full" }],
  });
  assert.equal(result.valid, true);
});

test("Accept half plate selection", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 2, plateSize: "half" }],
  });
  assert.equal(result.valid, true);
});

test("Reject invalid plate size", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 2, plateSize: "large" }],
  });
  assert.equal(result.valid, false);
});

test("Reject null plate size", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 2, plateSize: null }],
  });
  assert.equal(result.valid, false);
});

test("Accept existing orders without plate size", () => {
  const result = validateCreateOrder({
    source: "counter",
    items: [{ itemId: "ND505", quantity: 2 }],
  });
  assert.equal(result.valid, true);
});
