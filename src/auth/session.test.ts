import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createSessionToken,
  hashSessionToken,
  isSessionExpired,
  SESSION_DURATION_MS
} from "./session";

test("Generate secure session token", () => {
  const session = createSessionToken();

  assert.match(session.token, /^[a-f0-9]{64}$/);
});

test("Generate unique session tokens", () => {
  assert.notEqual(
    createSessionToken().token,
    createSessionToken().token
  );
});

test("Hash session token consistently", () => {
  const session = createSessionToken();

  assert.equal(
    hashSessionToken(session.token),
    session.tokenHash
  );
});

test("Stored hash differs from original token", () => {
  const session = createSessionToken();

  assert.notEqual(session.token, session.tokenHash);
});

test("Reject malformed session token", () => {
  assert.throws(
    () => hashSessionToken("invalid"),
    /Invalid session token/
  );
});

test("Set correct session expiry", () => {
  const now = new Date();
  const session = createSessionToken(now);

  assert.equal(
    session.expiresAt.getTime() - now.getTime(),
    SESSION_DURATION_MS
  );
});

test("Accept unexpired session", () => {
  const now = new Date();
  const session = createSessionToken(now);

  assert.equal(
    isSessionExpired(session.expiresAt, now),
    false
  );
});

test("Reject expired session", () => {
  const now = new Date();

  assert.equal(
    isSessionExpired(
      new Date(now.getTime() - 1000),
      now
    ),
    true
  );
});

test("Reject session at exact expiry time", () => {
  const now = new Date();

  assert.equal(
    isSessionExpired(now, now),
    true
  );
});

test("Reject invalid session dates", () => {
  assert.equal(
    isSessionExpired(new Date("invalid")),
    true
  );

  assert.throws(
    () => createSessionToken(new Date("invalid")),
    /Invalid session date/
  );
});
