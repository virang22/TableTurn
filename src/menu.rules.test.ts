import { test } from "node:test";
import { strictEqual } from "node:assert";
import { onSale, pickStation } from "./menu-rules";

test("most frequent station wins", () => {
  strictEqual(pickStation(["Dum", "Tawa", "Tawa"]).station, "Tawa");
  strictEqual(pickStation(["Dum", "Tawa", "Tawa"]).tie, false);
});

test("station tie is flagged", () => {
  strictEqual(pickStation(["Dum", "Tawa"]).tie, true);
});

test("morning dishes follow India time", () => {
  const slot = "Friday and Sunday morning";
  strictEqual(onSale(slot, new Date("2027-01-01T09:00:00+05:30")), true);
  strictEqual(onSale(slot, new Date("2027-01-01T13:00:00+05:30")), false);
  strictEqual(onSale(slot, new Date("2026-12-28T09:00:00+05:30")), false);
});
