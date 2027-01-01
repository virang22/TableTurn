import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveMenuPrice } from "./order.pricing";

test("Resolve full plate price", () => {
  assert.equal(
    resolveMenuPrice({ fullPrice: 300, halfPrice: 180 }, "full"),
    300
  );
});

test("Resolve half plate price", () => {
  assert.equal(
    resolveMenuPrice({ fullPrice: 300, halfPrice: 180 }, "half"),
    180
  );
});

test("Reject unavailable half plate", () => {
  assert.throws(
    () => resolveMenuPrice({ fullPrice: 300, halfPrice: null }, "half"),
    /Selected plate size is unavailable/
  );
});

test("Reject missing full plate price", () => {
  assert.throws(
    () => resolveMenuPrice({ fullPrice: null, halfPrice: null }, "full"),
    /Selected plate size is unavailable/
  );
});

test("Reject negative menu price", () => {
  assert.throws(
    () => resolveMenuPrice({ fullPrice: -300, halfPrice: 180 }, "full"),
    /Invalid menu price/
  );
});

test("Reject decimal menu price", () => {
  assert.throws(
    () => resolveMenuPrice({ fullPrice: 300.5, halfPrice: 180 }, "full"),
    /Invalid menu price/
  );
});
