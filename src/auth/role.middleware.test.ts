import { test } from "node:test";
import assert from "node:assert/strict";

import type {
  Request,
  Response,
  NextFunction
} from "express";

import type { StaffRole } from "../generated/prisma/client";
import { requireRoles } from "./role.middleware";

function run(
  role: StaffRole | undefined,
  allowed: StaffRole[]
) {
  let statusCode = 200;
  let nextCalled = false;

  const req = {} as Request;

  const res = {
    locals: {
      staff: role ? { role } : undefined
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(_body: unknown) {
      return this;
    }
  } as unknown as Response;

  const next = (() => {
    nextCalled = true;
  }) as NextFunction;

  requireRoles(...allowed)(req, res, next);

  return { statusCode, nextCalled };
}

test("Reject unauthenticated staff", () => {
  const result = run(undefined, ["WAITER"]);
  assert.equal(result.statusCode, 401);
  assert.equal(result.nextCalled, false);
});

test("Allow authorized administrator", () => {
  const result = run("ADMINISTRATOR", ["ADMINISTRATOR"]);
  assert.equal(result.nextCalled, true);
});

test("Allow authorized outlet manager", () => {
  const result = run("OUTLET_MANAGER", ["OUTLET_MANAGER"]);
  assert.equal(result.nextCalled, true);
});

test("Allow authorized waiter", () => {
  const result = run("WAITER", ["WAITER"]);
  assert.equal(result.nextCalled, true);
});

test("Allow authorized cashier", () => {
  const result = run("CASHIER", ["CASHIER"]);
  assert.equal(result.nextCalled, true);
});

test("Allow authorized kitchen staff", () => {
  const result = run("KITCHEN", ["KITCHEN"]);
  assert.equal(result.nextCalled, true);
});

test("Allow authorized banquet desk staff", () => {
  const result = run("BANQUET_DESK", ["BANQUET_DESK"]);
  assert.equal(result.nextCalled, true);
});

test("Allow authorized viewer", () => {
  const result = run("VIEWER", ["VIEWER"]);
  assert.equal(result.nextCalled, true);
});

test("Reject role outside allowed roles", () => {
  const result = run("VIEWER", ["CASHIER"]);
  assert.equal(result.statusCode, 403);
  assert.equal(result.nextCalled, false);
});

test("Allow multiple configured roles", () => {
  const result = run("CASHIER", ["WAITER", "CASHIER"]);
  assert.equal(result.nextCalled, true);
});

test("Deny access when no roles are allowed", () => {
  const result = run("ADMINISTRATOR", []);
  assert.equal(result.statusCode, 403);
  assert.equal(result.nextCalled, false);
});

test("Administrator cannot bypass configured roles", () => {
  const result = run("ADMINISTRATOR", ["KITCHEN"]);
  assert.equal(result.statusCode, 403);
  assert.equal(result.nextCalled, false);
});
