import { Router } from "express";
import type { PrismaClient, StaffRole } from "../generated/prisma/client";
import { requireAuthentication } from "../auth/auth.middleware";
import { requireRoles } from "../auth/role.middleware";
import { createAuthenticatedOrderController } from "./order.authenticated.controller";
import { orderApiErrorHandler } from "./order.api.errors";
import { createOrderStatusController } from "./order.status.controller";
import { localStatusRoles } from "./order.status.service";
import { orderCreationRoles } from "./order.source.policy";

// Integrated review candidate: only confirmed staff sources are permitted.
export function createAuthenticatedOrderRouter(prisma: PrismaClient,
  allowedRoles: readonly StaffRole[] = orderCreationRoles) {
  const router = Router();
  router.use((_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
  router.post("/", requireAuthentication(prisma), requireRoles(...allowedRoles), createAuthenticatedOrderController(prisma));
  router.patch("/:orderId/status", requireAuthentication(prisma), requireRoles(...localStatusRoles), createOrderStatusController(prisma));
  router.use(orderApiErrorHandler);
  return router;
}
