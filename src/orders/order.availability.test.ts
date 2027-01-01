import { test } from "node:test";
import assert from "node:assert/strict";
import { validateMenuAvailability } from "./order.availability";

test("Accept available menu item", () => {
  assert.doesNotThrow(() =>
    validateMenuAvailability({
      available: true,
      timeSlot: null
    })
  );
});

test("Reject unavailable menu item", () => {
  assert.throws(() =>
    validateMenuAvailability({
      available: false,
      timeSlot: null
    }),
    /Menu item is unavailable/
  );
});

test("Accept Friday-only item on Friday", () => {
  assert.doesNotThrow(() =>
    validateMenuAvailability(
      { available: true, timeSlot: "Friday only" },
      new Date("2027-01-01T09:00:00+05:30")
    )
  );
});

test("Reject Friday-only item on Monday", () => {
  assert.throws(() =>
    validateMenuAvailability(
      { available: true, timeSlot: "Friday only" },
      new Date("2027-01-04T09:00:00+05:30")
    ),
    /unavailable at this time/
  );
});

test("Accept morning item on Friday", () => {
  assert.doesNotThrow(() =>
    validateMenuAvailability(
      { available: true, timeSlot: "Friday and Sunday morning" },
      new Date("2027-01-01T11:59:00+05:30")
    )
  );
});

test("Accept morning item on Sunday", () => {
  assert.doesNotThrow(() =>
    validateMenuAvailability(
      { available: true, timeSlot: "Friday and Sunday morning" },
      new Date("2027-01-03T09:00:00+05:30")
    )
  );
});

test("Reject morning item at noon", () => {
  assert.throws(() =>
    validateMenuAvailability(
      { available: true, timeSlot: "Friday and Sunday morning" },
      new Date("2027-01-01T12:00:00+05:30")
    ),
    /unavailable at this time/
  );
});

test("Reject unknown time slot", () => {
  assert.throws(() =>
    validateMenuAvailability({
      available: true,
      timeSlot: "Unknown"
    }),
    /unavailable at this time/
  );
});

test("Reject invalid order date", () => {
  assert.throws(() =>
    validateMenuAvailability(
      { available: true, timeSlot: null },
      new Date("invalid")
    ),
    /Invalid order date/
  );
});
