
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
    /Invalid menu price/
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

const detailedMenu = new Map([
  ["ND505", {
    fullPrice: 300,
    halfPrice: 180,
    available: true,
    timeSlot: null
  }],
  ["ND523", {
    fullPrice: 360,
    halfPrice: 220,
    available: false,
    timeSlot: null
  }],
  ["ND536", {
    fullPrice: 60,
    halfPrice: null,
    available: true,
    timeSlot: null
  }],
  ["TEST001", {
    fullPrice: 400,
    halfPrice: 240,
    available: true,
    timeSlot: "Friday only"
  }]
]);

test("Calculate half plate order total", () => {
  const result = calculateOrderTotal(
    [{ itemId: "ND505", quantity: 2, plateSize: "half" }],
    detailedMenu
  );
  assert.equal(result.total, 360);
  assert.equal(result.items[0]!.plateSize, "half");
});

test("Default to full plate", () => {
  const result = calculateOrderTotal(
    [{ itemId: "ND505", quantity: 2 }],
    detailedMenu
  );
  assert.equal(result.total, 600);
  assert.equal(result.items[0]!.plateSize, "full");
});

test("Calculate mixed full and half plates", () => {
  const result = calculateOrderTotal(
    [
      { itemId: "ND505", quantity: 2, plateSize: "full" },
      { itemId: "ND505", quantity: 3, plateSize: "half" }
    ],
    detailedMenu
  );
  assert.equal(result.total, 1140);
});

test("Reject unavailable item during calculation", () => {
  assert.throws(() => calculateOrderTotal(
    [{ itemId: "ND523", quantity: 1 }],
    detailedMenu
  ), /Menu item is unavailable/);
});

test("Reject missing half plate price during calculation", () => {
  assert.throws(() => calculateOrderTotal(
    [{ itemId: "ND536", quantity: 1, plateSize: "half" }],
    detailedMenu
  ), /Selected plate size is unavailable/);
});

test("Reject order outside menu time slot", () => {
  assert.throws(() => calculateOrderTotal(
    [{ itemId: "TEST001", quantity: 1 }],
    detailedMenu,
    new Date("2027-01-04T09:00:00+05:30")
  ), /unavailable at this time/);
});

test("Accept order within menu time slot", () => {
  const result = calculateOrderTotal(
    [{ itemId: "TEST001", quantity: 1 }],
    detailedMenu,
    new Date("2027-01-01T09:00:00+05:30")
  );
  assert.equal(result.total, 400);
});

test("Reject half plate with legacy sample prices", () => {
  assert.throws(() => calculateOrderTotal(
    [{ itemId: "ND505", quantity: 1, plateSize: "half" }],
    menuPrices
  ), /Selected plate size is unavailable/);
});
