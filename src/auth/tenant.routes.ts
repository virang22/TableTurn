import { Router } from "express";
import type { PrismaClient } from "../generated/prisma/client";
import { requireAuthentication } from "./auth.middleware";
import { createTenantController } from "./tenant.controller";

export function createTenantRouter(
  prisma: PrismaClient
) {
  const router = Router();
  const controller = createTenantController(prisma);

  router.use(requireAuthentication(prisma));

  router.get(
    "/outlets/:id",
    controller.getOutlet
  );

  router.get(
    "/stations/:id",
    controller.getStation
  );

  return router;
}
