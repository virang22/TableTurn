
import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateOrderTotal } from "./order.calculation";

const menuPrices = new Map<string, number>([
  ["ND505", 300],
  ["ND523", 360],
  ["ND536", 60],
]);

test("Calculate total for a single item", () => {
  const result = calculateOrderTotal(
    [{ itemId: "ND505", quantity: 2 }],
    menuPrices
  );

  assert.equal(result.total, 600);
});

test("Calculate total for multiple items", () => {
  const result = calculateOrderTotal(
    [
      { itemId: "ND505", quantity: 2 },
      { itemId: "ND523", quantity: 1 },
      { itemId: "ND536", quantity: 3 },
    ],
    menuPrices
  );

  assert.equal(result.total, 1140);
});

test("Calculate correct item subtotal", () => {
  const result = calculateOrderTotal(
    [{ itemId: "ND536", quantity: 4 }],
    menuPrices
  );

  assert.equal(result.items[0]!.subtotal, 240);
});

test("Reject unknown menu item", () => {
  assert.throws(
    () => calculateOrderTotal(
      [{ itemId: "INVALID", quantity: 1 }],
      menuPrices
    ),
    /Menu item not found/
  );
});

test("Reject zero quantity", () => {
  assert.throws(
    () => calculateOrderTotal(
      [{ itemId: "ND505", quantity: 0 }],
      menuPrices
    ),
    /Quantity must be a positive integer/
  );
});

test("Reject negative quantity", () => {
  assert.throws(
    () => calculateOrderTotal(
      [{ itemId: "ND505", quantity: -2 }],
      menuPrices
    ),
    /Quantity must be a positive integer/
  );
});

test("Reject decimal quantity", () => {
  assert.throws(
    () => calculateOrderTotal(
      [{ itemId: "ND505", quantity: 1.5 }],
      menuPrices
    ),
    /Quantity must be a positive integer/
  );
});

test("Reject invalid menu price", () => {
  const invalidPrices = new Map([["ND505", -300]]);

  assert.throws(
    () => calculateOrderTotal(
      [{ itemId: "ND505", quantity: 1 }],
      invalidPrices
    ),
    /Invalid price/
  );
});

test("Reject empty order", () => {
  assert.throws(
    () => calculateOrderTotal([], menuPrices),
    /Order must contain at least one item/
  );
});

test("Reject unsafe order total", () => {
  assert.throws(
    () => calculateOrderTotal(
      [{ itemId: "ND505", quantity: Number.MAX_SAFE_INTEGER }],
      menuPrices
    ),
    /Order total exceeds allowed range/
  );
});
