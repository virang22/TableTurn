import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../generated/prisma/client";
import { createStockedOrder } from "./order.stock.service";
import { OrderApiError } from "./order.api.errors";

export function createAuthenticatedOrderController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const staff = res.locals.staff;
      if (!staff) throw new OrderApiError(401, "Authentication required");
      const order = await createStockedOrder(prisma, {
        companyId: staff.companyId, outletId: staff.outletId, staffId: staff.staffId
      }, req.body);
      res.status(201).json({ status: "success", message: "Order created successfully", data: order });
    } catch (error) { next(error); }
  };
}
