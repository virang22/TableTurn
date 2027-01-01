import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import express from "express";
import type { AddressInfo } from "node:net";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "./password";
import { createAuthRouter } from "./auth.routes";

test("Authentication HTTP integration", async t => {
  const url = new URL(process.env.DATABASE_URL ?? "");

  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5433");
  assert.equal(url.pathname, "/tableturn_tenant_test");

  const prisma = new PrismaClient();

  try {
    await prisma.$transaction(async tx => {
      const db = tx as unknown as PrismaClient;

      const company = await tx.company.create({
        data: {
          code: "HTTP_TEST_" + randomUUID(),
          name: "HTTP Test Company"
        }
      });

      const outlet = await tx.outlet.create({
        data: {
          companyId: company.id,
          code: "MAIN",
          name: "Test Outlet"
        }
      });

      const password = "TableTurn@Test123";

      const staff = await tx.staff.create({
        data: {
          companyId: company.id,
          outletId: outlet.id,
          name: "HTTP Test Staff",
          credentialId: "STAFF001",
          passwordHash: await hashPassword(password),
          role: "WAITER",
          active: true
        }
      });

      const app = express();

      app.use(express.json({ limit: "16kb" }));
      app.use("/api/v1/auth", createAuthRouter(db));

      const server = app.listen(0, "127.0.0.1");

      try {
        await new Promise<void>((resolve, reject) => {
          server.once("listening", resolve);
          server.once("error", reject);
        });

        const port = (server.address() as AddressInfo).port;
        const base = `http://127.0.0.1:${port}/api/v1/auth`;

        const input = {
          companyCode: company.code,
          credentialId: staff.credentialId,
          password
        };

        let token = "";

        async function login(body: unknown) {
          return fetch(base + "/login", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
          });
        }

        await t.test("Reject unauthenticated profile request", async () => {
          const response = await fetch(base + "/me");
          assert.equal(response.status, 401);
        });

        await t.test("Reject incorrect login password", async () => {
          const response = await login({
            ...input,
            password: "IncorrectPassword123"
          });

          assert.equal(response.status, 401);
        });

        await t.test("Reject wrong company", async () => {
          const response = await login({
            ...input,
            companyCode: "UNKNOWN_COMPANY"
          });

          assert.equal(response.status, 401);
        });

        await t.test("Login successfully through HTTP", async () => {
          const response = await login(input);
          assert.equal(response.status, 200);

          const body = await response.json();

          assert.equal(body.status, "success");
          assert.equal(body.data.staff.staffId, staff.id);
          assert.equal(body.data.staff.companyId, company.id);
          assert.equal(body.data.staff.outletId, outlet.id);

          token = body.data.token;

          assert.match(token, /^[a-f0-9]{64}$/);
          assert.equal(response.headers.get("cache-control"), "no-store");
          assert.equal(JSON.stringify(body).includes("passwordHash"), false);
          assert.equal(JSON.stringify(body).includes("tokenHash"), false);
        });

        await t.test("Return authenticated staff profile", async () => {
          const response = await fetch(base + "/me", {
            headers: {
              Authorization: "Bearer " + token
            }
          });

          assert.equal(response.status, 200);

          const body = await response.json();

          assert.equal(body.data.staffId, staff.id);
          assert.equal(body.data.role, "WAITER");
          assert.equal(body.data.companyId, company.id);
        });

        await t.test("Reject malformed session token", async () => {
          const response = await fetch(base + "/me", {
            headers: {
              Authorization: "Bearer invalid"
            }
          });

          assert.equal(response.status, 401);
        });

        await t.test("Logout successfully", async () => {
          const response = await fetch(base + "/logout", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + token
            }
          });

          assert.equal(response.status, 200);
        });

        await t.test("Reject revoked session over HTTP", async () => {
          const response = await fetch(base + "/me", {
            headers: {
              Authorization: "Bearer " + token
            }
          });

          assert.equal(response.status, 401);
        });

        await t.test("Reject logout without token", async () => {
          const response = await fetch(base + "/logout", {
            method: "POST"
          });

          assert.equal(response.status, 401);
        });

        await t.test("Allow fourth and fifth login attempts", async () => {
          for (let i = 0; i < 2; i++) {
            const response = await login({
              ...input,
              password: "IncorrectPassword123"
            });

            assert.equal(response.status, 401);
          }
        });

        await t.test("Block sixth login attempt with HTTP 429", async () => {
          const response = await login(input);

          assert.equal(response.status, 429);
          assert.ok(response.headers.get("retry-after"));
          assert.equal(response.headers.get("cache-control"), "no-store");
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

      throw new Error("HTTP_TEST_ROLLBACK");

    }, { timeout: 60000 });

  } catch (error) {
    if (!(error instanceof Error) ||
        error.message !== "HTTP_TEST_ROLLBACK") {
      throw error;
    }
  } finally {
    await prisma.$disconnect();
  }
});
