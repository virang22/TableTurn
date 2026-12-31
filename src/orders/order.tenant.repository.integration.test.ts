import { test } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "../generated/prisma/client";
import { loadTenantOrderMenu } from "./order.tenant.repository";

const A = "order-test-company-a";
const B = "order-test-company-b";
const A1 = "order-test-outlet-a1";
const A2 = "order-test-outlet-a2";
const B1 = "order-test-outlet-b1";

test("Tenant menu database isolation", async (t) => {
  const url = new URL(process.env.DATABASE_URL || "");

  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5433");
  assert.equal(url.pathname, "/tableturn_order_test");

  const prisma = new PrismaClient();

  try {
    await t.test("Load own outlet menu price", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, ["TEST101"]);
      assert.equal(menu.size, 1);
      assert.equal(menu.get("TEST101")?.fullPrice, 300);
      assert.equal(menu.get("TEST101")?.halfPrice, 180);
    });

    await t.test("Same code uses correct company price", async () => {
      const menu = await loadTenantOrderMenu(prisma, B, B1, ["TEST101"]);
      assert.equal(menu.get("TEST101")?.fullPrice, 400);
    });

    await t.test("Reject cross-company outlet", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, B1, ["TEST101"]);
      assert.equal(menu.size, 0);
    });

    await t.test("Reject menu from another outlet", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, ["TEST102"]);
      assert.equal(menu.size, 0);
    });

    await t.test("Load correct second outlet menu", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A2, ["TEST102"]);
      assert.equal(menu.get("TEST102")?.fullPrice, 350);
    });

    await t.test("Preserve unavailable menu status", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, ["TEST103"]);
      assert.equal(menu.get("TEST103")?.available, false);
    });

    await t.test("Exclude unmapped legacy menu", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, ["TEST104"]);
      assert.equal(menu.size, 0);
    });

    await t.test("Reject unknown menu code", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, ["UNKNOWN"]);
      assert.equal(menu.size, 0);
    });

    await t.test("Deduplicate requested menu codes", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, ["TEST101", "TEST101"]);
      assert.equal(menu.size, 1);
    });

    await t.test("Reject missing company context", async () => {
      await assert.rejects(
        loadTenantOrderMenu(prisma, "", A1, ["TEST101"])
      );
    });

    await t.test("Reject missing outlet context", async () => {
      await assert.rejects(
        loadTenantOrderMenu(prisma, A, "", ["TEST101"])
      );
    });

    await t.test("Accept empty menu request", async () => {
      const menu = await loadTenantOrderMenu(prisma, A, A1, []);
      assert.equal(menu.size, 0);
    });

    await t.test("Exclude inactive outlet", async () => {
      const rollback = new Error("ROLLBACK_TEST");

      await assert.rejects(
        prisma.$transaction(async (tx) => {
          await tx.outlet.update({
            where: { id: A1 },
            data: { active: false }
          });

          const menu = await loadTenantOrderMenu(tx, A, A1, ["TEST101"]);
          assert.equal(menu.size, 0);

          throw rollback;
        }),
        (error) => error === rollback
      );
    });

    await t.test("Exclude inactive company", async () => {
      const rollback = new Error("ROLLBACK_TEST");

      await assert.rejects(
        prisma.$transaction(async (tx) => {
          await tx.company.update({
            where: { id: A },
            data: { active: false }
          });

          const menu = await loadTenantOrderMenu(tx, A, A1, ["TEST101"]);
          assert.equal(menu.size, 0);

          throw rollback;
        }),
        (error) => error === rollback
      );
    });

  } finally {
    await prisma.$disconnect();
  }
});
