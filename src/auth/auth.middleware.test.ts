import { test } from "node:test";
import assert from "node:assert/strict";
import type {
  Request,
  Response,
  NextFunction
} from "express";
import type { PrismaClient } from "../generated/prisma/client";
import {
  extractBearerToken,
  requireAuthentication
} from "./auth.middleware";

const TOKEN = "a".repeat(64);

test("Extract valid bearer token", () => {
  assert.equal(
    extractBearerToken("Bearer " + TOKEN),
    TOKEN
  );
});

test("Accept lowercase bearer scheme", () => {
  assert.equal(
    extractBearerToken("bearer " + TOKEN),
    TOKEN
  );
});

test("Reject missing authorization", () => {
  assert.equal(extractBearerToken(undefined), null);
});

test("Reject malformed bearer token", () => {
  assert.equal(
    extractBearerToken("Bearer invalid"),
    null
  );
});

test("Reject unsupported authorization scheme", () => {
  assert.equal(
    extractBearerToken("Basic " + TOKEN),
    null
  );
});

test("Reject token without bearer scheme", () => {
  assert.equal(extractBearerToken(TOKEN), null);
});

test("Reject multiple authorization values", () => {
  assert.equal(
    extractBearerToken([
      "Bearer " + TOKEN,
      "Bearer " + TOKEN
    ]),
    null
  );
});

test("Reject uppercase hexadecimal token", () => {
  assert.equal(
    extractBearerToken("Bearer " + TOKEN.toUpperCase()),
    null
  );
});

function setup(
  authorization: string | undefined,
  session: unknown,
  databaseError?: Error
) {
  let statusCode = 200;
  let body: unknown;
  let nextCalled = false;
  let nextError: unknown;
  let queries = 0;

  const headers: Record<string, string> = {};

  const prisma = {
    staffSession: {
      findFirst: async () => {
        queries++;
        if (databaseError) throw databaseError;
        return session;
      }
    }
  } as unknown as PrismaClient;

  const req = {
    headers: { authorization }
  } as Request;

  const res = {
    locals: {},
    setHeader(name: string, value: string) {
      headers[name] = value;
      return this;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    }
  } as unknown as Response;

  const next = ((error?: unknown) => {
    nextCalled = true;
    nextError = error;
  }) as NextFunction;

  return {
    run: () => requireAuthentication(prisma)(
      req, res, next
    ),
    result: () => ({
      statusCode,
      body,
      nextCalled,
      nextError,
      queries,
      headers,
      staff: res.locals.staff
    })
  };
}

test("Reject unauthenticated API request", async () => {
  const ctx = setup(undefined, null);
  await ctx.run();

  assert.equal(ctx.result().statusCode, 401);
  assert.equal(ctx.result().nextCalled, false);
  assert.equal(ctx.result().queries, 0);
});

test("Reject invalid or expired session", async () => {
  const ctx = setup("Bearer " + TOKEN, null);
  await ctx.run();

  assert.equal(ctx.result().statusCode, 401);
  assert.equal(ctx.result().nextCalled, false);
});

test("Attach verified staff context", async () => {
  const ctx = setup("Bearer " + TOKEN, {
    staff: {
      id: "staff-1",
      name: "Test Staff",
      companyId: "company-1",
      outletId: "outlet-1",
      role: "WAITER"
    }
  });

  await ctx.run();

  assert.equal(ctx.result().nextCalled, true);
  assert.equal(ctx.result().staff.staffId, "staff-1");
  assert.equal(ctx.result().staff.companyId, "company-1");
  assert.equal(ctx.result().staff.outletId, "outlet-1");
  assert.equal(ctx.result().staff.role, "WAITER");
});

test("Disable caching for authentication responses", async () => {
  const ctx = setup(undefined, null);
  await ctx.run();

  assert.equal(
    ctx.result().headers["Cache-Control"],
    "no-store"
  );
});

test("Forward database errors to error handler", async () => {
  const error = new Error("Database unavailable");
  const ctx = setup("Bearer " + TOKEN, null, error);

  await ctx.run();

  assert.equal(ctx.result().nextCalled, true);
  assert.equal(ctx.result().nextError, error);
});
