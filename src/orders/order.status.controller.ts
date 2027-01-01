import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../generated/prisma/client";
import { updatePersistentOrderStatus } from "./order.status.service";
import { OrderApiError } from "./order.api.errors";

export function createOrderStatusController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const staff = res.locals.staff;
      if (!staff) throw new OrderApiError(401, "Authentication required");
      const order = await updatePersistentOrderStatus(prisma, {
        companyId: staff.companyId, outletId: staff.outletId, staffId: staff.staffId
      }, req.params.orderId, req.body);
      res.status(200).json({ status: "success", message: "Order status updated", data: order });
    } catch (error) { next(error); }
  };
}
