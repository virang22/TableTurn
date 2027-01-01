import { randomBytes, createHash } from "node:crypto";

export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export function hashSessionToken(token: string): string {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    throw new Error("Invalid session token");
  }

  return createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function createSessionToken(now = new Date()) {
  if (!Number.isFinite(now.getTime())) {
    throw new Error("Invalid session date");
  }

  const token = randomBytes(32).toString("hex");

  return {
    token,
    tokenHash: hashSessionToken(token),
    expiresAt: new Date(
      now.getTime() + SESSION_DURATION_MS
    )
  };
}

export function isSessionExpired(
  expiresAt: Date,
  now = new Date()
): boolean {
  if (
    !Number.isFinite(expiresAt.getTime()) ||
    !Number.isFinite(now.getTime())
  ) {
    return true;
  }

  return expiresAt.getTime() <= now.getTime();
}
