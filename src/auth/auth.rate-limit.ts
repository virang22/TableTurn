import { rateLimit } from "express-rate-limit";

export function createLoginRateLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    passOnStoreError: false,
    message: {
      status: "error",
      message: "Too many login attempts. Please try again later."
    }
  });
}
