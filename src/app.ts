import express from "express";
import type { ErrorRequestHandler } from "express";
import type { PrismaClient } from "./generated/prisma/client";
import { createAuthRouter } from "./auth/auth.routes";
import { createTenantRouter } from "./auth/tenant.routes";
import { requireAuthentication } from "./auth/auth.middleware";
import { createAuthenticatedOrderRouter } from "./orders/order.authenticated.routes";
import { orderCreationRoles } from "./orders/order.source.policy";
import { onSale } from "./menu-rules";
import { indiaServiceDate } from "./nihari/nihari.stock.service";

// App factory for the real application and isolated HTTP integration tests.
export function createApp(prisma: PrismaClient) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (_req, res) => {
    res.send("Welcome to TableTurn API!");
  });
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "success", message: "TableTurn API is running" });
  });

  app.use("/api/v1/auth", createAuthRouter(prisma));

  app.get("/api/v1/outlets/:id/menu", requireAuthentication(prisma), async (req, res, next) => {
    try {
      const staff = res.locals.staff;
      const requested = req.params.id;
      if (typeof requested !== "string" || !requested.trim() || requested.length > 100) {
        res.status(400).json({ status: "error", message: "Invalid outlet" });
        return;
      }
      const outlet = await prisma.outlet.findFirst({
        where: {
          id: staff.outletId, companyId: staff.companyId, active: true, company: { active: true },
          OR: [{ id: requested }, { code: requested }, { code: requested.toUpperCase() }]
        },
        select: { id: true }
      });
      if (!outlet) {
        res.status(404).json({ status: "error", message: "Outlet not found" });
        return;
      }

      // Alternate menu dates are permitted only under explicit test mode.
      const testAt = process.env.NODE_ENV === "test" ? req.query.at : undefined;
      if (testAt !== undefined && typeof testAt !== "string") {
        res.status(400).json({ status: "error", message: "Invalid menu date" });
        return;
      }
      const at = testAt === undefined ? new Date() : new Date(testAt);
      if (!Number.isFinite(at.getTime())) {
        res.status(400).json({ status: "error", message: "Invalid menu date" });
        return;
      }

      const mayOrder = orderCreationRoles.includes(staff.role);
      const items = await prisma.menuItem.findMany({
        where: {
          companyId: staff.companyId, outletId: outlet.id, available: true,
          tenantCompany: { active: true }, tenantOutlet: { active: true }
        },
        select: {
          id: true, code: true, name: true, section: true, station: true,
          fullPrice: true, halfPrice: true, timeSlot: true, available: true,
          nihariStockEnabled: true,
          nihariStocks: {
            where: { serviceDate: indiaServiceDate(at) },
            select: { availablePortions: true }
          },
          dumBatches: {
            where: { open: true, remainingTenths: { gt: 0 } },
            select: { id: true, remainingTenths: true }
          }
        },
        orderBy: { code: "asc" }
      });
      res.json(items.filter(item => onSale(item.timeSlot, at)).map(({ dumBatches, nihariStocks, nihariStockEnabled, ...item }) =>
        mayOrder ? (nihariStockEnabled
          ? { ...item, batches: [], nihariAvailablePortions: nihariStocks[0]?.availablePortions ?? 0 }
          : { ...item, batches: dumBatches }) : item
      ));
    } catch (error) { next(error); }
  });

  // Keep routing order deliberate: the tenant router uses authentication globally.
  // Mount the supported order paths first and do not mount the old public prototype.
  app.use("/api/v1/orders", createAuthenticatedOrderRouter(prisma));
  app.use("/api/v1", createTenantRouter(prisma));

  app.use((_req, res) => {
    res.status(404).json({ status: "error", message: "Not found" });
  });

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) { next(error); return; }
    if (error && typeof error === "object" && error.type === "entity.parse.failed") {
      res.status(400).json({ status: "error", message: "Invalid JSON" }); return;
    }
    if (error && typeof error === "object" && error.type === "entity.too.large") {
      res.status(413).json({ status: "error", message: "Request body too large" }); return;
    }
    // Never return SQL, connection details, passwords or stack traces to clients.
    res.status(500).json({ status: "error", message: "Unable to process request" });
  };
  app.use(handleError);
  return app;
}
