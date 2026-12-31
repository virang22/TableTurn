import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import express from "express";
import type { AddressInfo } from "node:net";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "./password";
import { createAuthRouter } from "./auth.routes";
import { createTenantRouter } from "./tenant.routes";

test("Tenant isolation HTTP integration", async t => {
  const url = new URL(process.env.DATABASE_URL ?? "");

  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5433");
  assert.equal(url.pathname, "/tableturn_tenant_test");

  const prisma = new PrismaClient();

  try {
    await prisma.$transaction(async tx => {
      const db = tx as unknown as PrismaClient;

      const companyA = await tx.company.create({
        data: {
          code: "TENANT_A_" + randomUUID(),
          name: "Tenant Test A"
        }
      });

      const companyB = await tx.company.create({
        data: {
          code: "TENANT_B_" + randomUUID(),
          name: "Tenant Test B"
        }
      });

      const outletA = await tx.outlet.create({
        data: {
          companyId: companyA.id,
          code: "MAIN",
          name: "Outlet A"
        }
      });

      const outletA2 = await tx.outlet.create({
        data: {
          companyId: companyA.id,
          code: "SECOND",
          name: "Second Outlet A"
        }
      });

      const outletB = await tx.outlet.create({
        data: {
          companyId: companyB.id,
          code: "MAIN",
          name: "Outlet B"
        }
      });

      const stationA = await tx.station.create({
        data: {
          outletId: outletA.id,
          code: "KITCHEN",
          name: "Kitchen A"
        }
      });

      const stationA2 = await tx.station.create({
        data: {
          outletId: outletA2.id,
          code: "KITCHEN",
          name: "Second Kitchen A"
        }
      });

      const stationB = await tx.station.create({
        data: {
          outletId: outletB.id,
          code: "KITCHEN",
          name: "Kitchen B"
        }
      });

      const password = "TableTurn@Test123";

      await tx.staff.create({
        data: {
          companyId: companyA.id,
          outletId: outletA.id,
          name: "Tenant Test Staff",
          credentialId: "STAFF001",
          passwordHash: await hashPassword(password),
          role: "WAITER",
          active: true
        }
      });

      const app = express();

      app.use(express.json({ limit: "16kb" }));
      app.use("/api/v1/auth", createAuthRouter(db));
      app.use("/api/v1/tenant", createTenantRouter(db));

      const server = app.listen(0, "127.0.0.1");

      try {
        await new Promise<void>((resolve, reject) => {
          server.once("listening", resolve);
          server.once("error", reject);
        });

        const port = (server.address() as AddressInfo).port;
        const base = `http://127.0.0.1:${port}/api/v1`;

        const login = await fetch(base + "/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            companyCode: companyA.code,
            credentialId: "STAFF001",
            password
          })
        });

        assert.equal(login.status, 200);

        const body = await login.json();
        const token = body.data.token;

        async function get(path: string) {
          return fetch(base + "/tenant" + path, {
            headers: {
              Authorization: "Bearer " + token
            }
          });
        }

        async function notFound(path: string) {
          const response = await get(path);
          assert.equal(response.status, 404);
          assert.deepEqual(await response.json(), {
            status: "error",
            message: "Not found"
          });
        }

        await t.test("Reject unauthenticated outlet access", async () => {
          const response = await fetch(
            base + "/tenant/outlets/" + outletA.id
          );
          assert.equal(response.status, 401);
        });

        await t.test("Allow assigned outlet access", async () => {
          const response = await get("/outlets/" + outletA.id);
          assert.equal(response.status, 200);
          const result = await response.json();
          assert.equal(result.data.id, outletA.id);
          assert.equal(result.data.companyId, companyA.id);
        });

        await t.test("Reject cross-company outlet access", async () => {
          await notFound("/outlets/" + outletB.id);
        });

        await t.test("Reject another outlet in same company", async () => {
          await notFound("/outlets/" + outletA2.id);
        });

        await t.test("Allow assigned outlet station", async () => {
          const response = await get("/stations/" + stationA.id);
          assert.equal(response.status, 200);
          const result = await response.json();
          assert.equal(result.data.id, stationA.id);
          assert.equal(result.data.outletId, outletA.id);
        });

        await t.test("Reject cross-company station access", async () => {
          await notFound("/stations/" + stationB.id);
        });

        await t.test("Reject another outlet station", async () => {
          await notFound("/stations/" + stationA2.id);
        });

        await t.test("Reject unknown outlet", async () => {
          await notFound("/outlets/" + randomUUID());
        });

        await t.test("Reject unknown station", async () => {
          await notFound("/stations/" + randomUUID());
        });

        await t.test("Reject inactive station", async () => {
          await tx.station.update({
            where: { id: stationA.id },
            data: { active: false }
          });

          await notFound("/stations/" + stationA.id);
        });

        await t.test("Ignore spoofed company and outlet headers", async () => {
          const response = await fetch(
            base + "/tenant/outlets/" + outletB.id,
            {
              headers: {
                Authorization: "Bearer " + token,
                "X-Company-Id": companyB.id,
                "X-Outlet-Id": outletB.id
              }
            }
          );

          assert.equal(response.status, 404);
        });

        await t.test("Reject access after outlet deactivation", async () => {
          await tx.outlet.update({
            where: { id: outletA.id },
            data: { active: false }
          });

          const response = await get("/outlets/" + outletA.id);
          assert.equal(response.status, 401);
        });

      } finally {
        server.closeAllConnections();

        await new Promise<void>((resolve, reject) => {
          server.close(error => {
            if (error) reject(error);
            else resolve();
          });
        });
      }

      throw new Error("TENANT_TEST_ROLLBACK");

    }, { timeout: 60000 });

  } catch (error) {
    if (!(error instanceof Error) ||
        error.message !== "TENANT_TEST_ROLLBACK") {
      throw error;
    }
  } finally {
    await prisma.$disconnect();
  }
});
