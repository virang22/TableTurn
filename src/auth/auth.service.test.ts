import { test } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "../generated/prisma/client";
import { authenticateStaff } from "./auth.service";
import { hashPassword } from "./password";

const PASSWORD = "TableTurn@Test123";

const input = {
  companyCode: "TEST_A",
  credentialId: "STAFF001",
  password: PASSWORD
};

const staff = {
  id: "staff-1",
  name: "Test Staff",
  companyId: "company-1",
  outletId: "outlet-1",
  role: "WAITER"
};

const passwordHash = hashPassword(PASSWORD);

function mockPrisma(
  findFirst: (query: any) => Promise<any>
): PrismaClient {
  return {
    staff: { findFirst }
  } as unknown as PrismaClient;
}

async function validStaff() {
  return {
    ...staff,
    passwordHash: await passwordHash
  };
}

test("Authenticate valid staff credentials", async () => {
  const prisma = mockPrisma(validStaff);

  const result = await authenticateStaff(prisma, input);

  assert.deepEqual(result, {
    staffId: staff.id,
    name: staff.name,
    companyId: staff.companyId,
    outletId: staff.outletId,
    role: staff.role
  });
});

test("Reject incorrect password", async () => {
  const prisma = mockPrisma(validStaff);

  assert.equal(await authenticateStaff(prisma, {
    ...input,
    password: "IncorrectPassword123"
  }), null);
});

test("Reject unknown staff", async () => {
  const prisma = mockPrisma(async () => null);

  assert.equal(
    await authenticateStaff(prisma, input),
    null
  );
});

test("Reject missing login input", async () => {
  const prisma = mockPrisma(async () => {
    throw new Error("Database should not be called");
  });

  assert.equal(
    await authenticateStaff(prisma, null),
    null
  );
});

test("Reject missing company code", async () => {
  const prisma = mockPrisma(async () => {
    throw new Error("Database should not be called");
  });

  assert.equal(await authenticateStaff(prisma, {
    ...input,
    companyCode: ""
  }), null);
});

test("Reject missing credential ID", async () => {
  const prisma = mockPrisma(async () => {
    throw new Error("Database should not be called");
  });

  assert.equal(await authenticateStaff(prisma, {
    ...input,
    credentialId: ""
  }), null);
});

test("Reject oversized password", async () => {
  const prisma = mockPrisma(async () => {
    throw new Error("Database should not be called");
  });

  assert.equal(await authenticateStaff(prisma, {
    ...input,
    password: "a".repeat(1025)
  }), null);
});

test("Scope login query to requested company", async () => {
  const prisma = mockPrisma(async query => {
    assert.equal(query.where.company.code, "TEST_A");
    assert.equal(query.where.credentialId, "STAFF001");
    return validStaff();
  });

  assert.ok(await authenticateStaff(prisma, input));
});

test("Require active staff company and outlet", async () => {
  const prisma = mockPrisma(async query => {
    assert.equal(query.where.active, true);
    assert.equal(query.where.company.active, true);
    assert.equal(query.where.outlet.active, true);
    return null;
  });

  assert.equal(
    await authenticateStaff(prisma, input),
    null
  );
});

test("Never expose password hash in response", async () => {
  const prisma = mockPrisma(validStaff);

  const result = await authenticateStaff(prisma, input);

  assert.ok(result);
  assert.equal("passwordHash" in result, false);
  assert.equal("password" in result, false);
});

test("Ignore client supplied role and tenant IDs", async () => {
  const prisma = mockPrisma(validStaff);

  const result = await authenticateStaff(prisma, {
    ...input,
    role: "ADMINISTRATOR",
    companyId: "other-company",
    outletId: "other-outlet"
  });

  assert.ok(result);
  assert.equal(result.role, "WAITER");
  assert.equal(result.companyId, "company-1");
  assert.equal(result.outletId, "outlet-1");
});
