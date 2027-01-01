import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "./password";
import { hashSessionToken } from "./session";
import {
  createStaffSession,
  verifyStaffSession,
  revokeStaffSession
} from "./session.service";

test("PostgreSQL staff session integration", async t => {
  const url = new URL(process.env.DATABASE_URL ?? "");

  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "5433");
  assert.equal(url.pathname, "/tableturn_tenant_test");

  const prisma = new PrismaClient();
  const suffix = randomUUID();
  const password = "TableTurn@Test123";

  try {
    await prisma.$transaction(async tx => {
      const db = tx as unknown as PrismaClient;

      const company = await tx.company.create({
        data: {
          code: "AUTH_A_" + suffix,
          name: "Auth Test Company A"
        }
      });

      const otherCompany = await tx.company.create({
        data: {
          code: "AUTH_B_" + suffix,
          name: "Auth Test Company B"
        }
      });

      const outlet = await tx.outlet.create({
        data: {
          companyId: company.id,
          code: "MAIN",
          name: "Test Outlet"
        }
      });

      const staff = await tx.staff.create({
        data: {
          companyId: company.id,
          outletId: outlet.id,
          name: "Test Staff",
          credentialId: "STAFF001",
          passwordHash: await hashPassword(password),
          role: "WAITER",
          active: true
        }
      });

      const input = {
        companyCode: company.code,
        credentialId: staff.credentialId,
        password
      };

      const session = await createStaffSession(db, input);
      assert.ok(session);

      await t.test("Valid staff login", () => {
        assert.equal(session.staff.staffId, staff.id);
        assert.equal(session.staff.companyId, company.id);
      });

      await t.test("Store only session token hash", async () => {
        const stored = await tx.staffSession.findUnique({
          where: {
            tokenHash: hashSessionToken(session.token)
          }
        });

        assert.ok(stored);
        assert.notEqual(stored.tokenHash, session.token);
      });

      await t.test("Verify active session", async () => {
        const result = await verifyStaffSession(db, session.token);
        assert.ok(result);
        assert.equal(result.staffId, staff.id);
        assert.equal(result.outletId, outlet.id);
      });

      await t.test("Reject incorrect password", async () => {
        assert.equal(await createStaffSession(db, {
          ...input,
          password: "WrongPassword123"
        }), null);
      });

      await t.test("Reject cross-company login", async () => {
        assert.equal(await createStaffSession(db, {
          ...input,
          companyCode: otherCompany.code
        }), null);
      });

      await t.test("Reject malformed token", async () => {
        assert.equal(
          await verifyStaffSession(db, "invalid"),
          null
        );
      });

      await t.test("Reject inactive staff", async () => {
        await tx.staff.update({
          where: { id: staff.id },
          data: { active: false }
        });

        assert.equal(await createStaffSession(db, input), null);
        assert.equal(await verifyStaffSession(db, session.token), null);

        await tx.staff.update({
          where: { id: staff.id },
          data: { active: true }
        });
      });

      await t.test("Reject inactive outlet", async () => {
        await tx.outlet.update({
          where: { id: outlet.id },
          data: { active: false }
        });

        assert.equal(await createStaffSession(db, input), null);
        assert.equal(await verifyStaffSession(db, session.token), null);

        await tx.outlet.update({
          where: { id: outlet.id },
          data: { active: true }
        });
      });

      await t.test("Reject inactive company", async () => {
        await tx.company.update({
          where: { id: company.id },
          data: { active: false }
        });

        assert.equal(await createStaffSession(db, input), null);
        assert.equal(await verifyStaffSession(db, session.token), null);

        await tx.company.update({
          where: { id: company.id },
          data: { active: true }
        });
      });

      await t.test("Use current staff role", async () => {
        await tx.staff.update({
          where: { id: staff.id },
          data: { role: "CASHIER" }
        });

        const result = await verifyStaffSession(db, session.token);
        assert.equal(result?.role, "CASHIER");
      });

      await t.test("Reject expired session", async () => {
        const expired = await createStaffSession(db, input);
        assert.ok(expired);

        await tx.staffSession.update({
          where: {
            tokenHash: hashSessionToken(expired.token)
          },
          data: {
            expiresAt: new Date(Date.now() - 1000)
          }
        });

        assert.equal(
          await verifyStaffSession(db, expired.token),
          null
        );
      });

      await t.test("Revoke session successfully", async () => {
        assert.equal(
          await revokeStaffSession(db, session.token),
          true
        );

        assert.equal(
          await verifyStaffSession(db, session.token),
          null
        );
      });

      await t.test("Reject repeated session revocation", async () => {
        assert.equal(
          await revokeStaffSession(db, session.token),
          false
        );
      });

      throw new Error("TEST_ROLLBACK");
    }, { timeout: 60000 });

  } catch (error) {
    if (!(error instanceof Error) ||
        error.message !== "TEST_ROLLBACK") {
      throw error;
    }
  } finally {
    await prisma.$disconnect();
  }
});
