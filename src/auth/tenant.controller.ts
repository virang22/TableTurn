import type {
  Request,
  Response,
  NextFunction
} from "express";

import type { PrismaClient } from "../generated/prisma/client";

import {
  findScopedOutlet,
  findScopedStation
} from "./tenant.service";

export function createTenantController(
  prisma: PrismaClient
) {
  return {
    getOutlet: async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const outlet = await findScopedOutlet(
          prisma,
          res.locals.staff,
          String(req.params.id)
        );

        if (!outlet) {
          res.status(404).json({
            status: "error",
            message: "Not found"
          });
          return;
        }

        res.status(200).json({
          status: "success",
          data: outlet
        });
      } catch (error) {
        next(error);
      }
    },

    getStation: async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const station = await findScopedStation(
          prisma,
          res.locals.staff,
          String(req.params.id)
        );

        if (!station) {
          res.status(404).json({
            status: "error",
            message: "Not found"
          });
          return;
        }

        res.status(200).json({
          status: "success",
          data: station
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
