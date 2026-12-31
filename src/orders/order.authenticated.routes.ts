import { Router } from "express";
import type { PrismaClient, StaffRole } from "../generated/prisma/client";
import { requireAuthentication } from "../auth/auth.middleware";
import { requireRoles } from "../auth/role.middleware";
import { createAuthenticatedOrderController } from "./order.authenticated.controller";
import { orderApiErrorHandler } from "./order.api.errors";

// Kept unmounted in production until the team approves the role/source matrix.
export function createAuthenticatedOrderRouter(prisma: PrismaClient,
  allowedRoles: readonly StaffRole[] = ["CASHIER", "WAITER", "BANQUET_DESK"]) {
  const router = Router();
  router.use((_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
  router.post("/", requireAuthentication(prisma), requireRoles(...allowedRoles), createAuthenticatedOrderController(prisma));
  router.use(orderApiErrorHandler);
  return router;
}
