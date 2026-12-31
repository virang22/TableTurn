import { Router } from "express";
import type { PrismaClient } from "../generated/prisma/client";
import { createAuthController } from "./auth.controller";
import { requireAuthentication } from "./auth.middleware";
import { createLoginRateLimiter } from "./auth.rate-limit";

export function createAuthRouter(
  prisma: PrismaClient
) {
  const router = Router();
  const controller = createAuthController(prisma);

  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  router.post(
    "/login",
    createLoginRateLimiter(),
    controller.login
  );

  router.post("/logout", controller.logout);

  router.get(
    "/me",
    requireAuthentication(prisma),
    controller.me
  );

  return router;
}
