import { test } from "node:test";
import assert from "node:assert/strict";
import { canUpdateOrderStatus } from "./order.status";

test("Allow pending to preparing", () => {
  assert.equal(
    canUpdateOrderStatus("pending", "preparing"),
    true
  );
});

test("Allow preparing to ready", () => {
  assert.equal(
    canUpdateOrderStatus("preparing", "ready"),
    true
  );
});

test("Allow ready to served", () => {
  assert.equal(
    canUpdateOrderStatus("ready", "served"),
    true
  );
});

test("Allow pending to cancelled", () => {
  assert.equal(
    canUpdateOrderStatus("pending", "cancelled"),
    true
  );
});

test("Allow preparing to cancelled", () => {
  assert.equal(
    canUpdateOrderStatus("preparing", "cancelled"),
    true
  );
});

test("Reject pending to served", () => {
  assert.equal(
    canUpdateOrderStatus("pending", "served"),
    false
  );
});

test("Reject served to pending", () => {
  assert.equal(
    canUpdateOrderStatus("served", "pending"),
    false
  );
});

test("Reject cancelled to preparing", () => {
  assert.equal(
    canUpdateOrderStatus("cancelled", "preparing"),
    false
  );
});