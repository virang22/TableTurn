import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword
} from "./password";

const PASSWORD = "TableTurn@Test123";

test("Hash password successfully", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.notEqual(hash, PASSWORD);
  assert.ok(hash.startsWith("scrypt-v1:"));
});

test("Verify correct password", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.equal(
    await verifyPassword(PASSWORD, hash),
    true
  );
});

test("Reject incorrect password", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.equal(
    await verifyPassword("WrongPassword123", hash),
    false
  );
});

test("Generate unique salts", async () => {
  const first = await hashPassword(PASSWORD);
  const second = await hashPassword(PASSWORD);

  assert.notEqual(first, second);
});

test("Reject short password", async () => {
  await assert.rejects(
    () => hashPassword("short"),
    /Invalid password length/
  );
});

test("Reject oversized password", async () => {
  await assert.rejects(
    () => hashPassword("a".repeat(1025)),
    /Invalid password length/
  );
});

test("Reject malformed password hash", async () => {
  assert.equal(
    await verifyPassword(PASSWORD, "invalid-hash"),
    false
  );
});

test("Reject unsupported hash version", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.equal(
    await verifyPassword(
      PASSWORD,
      hash.replace("scrypt-v1", "unknown-v1")
    ),
    false
  );
});

test("Reject oversized verification input", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.equal(
    await verifyPassword("a".repeat(1025), hash),
    false
  );
});

test("Reject tampered password hash", async () => {
  const hash = await hashPassword(PASSWORD);
  const last = hash.endsWith("0") ? "1" : "0";
  const tampered = hash.slice(0, -1) + last;

  assert.equal(
    await verifyPassword(PASSWORD, tampered),
    false
  );
});
