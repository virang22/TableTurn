import type {
  Request,
  Response,
  NextFunction
} from "express";

import type { PrismaClient } from "../generated/prisma/client";

import {
  createStaffSession,
  revokeStaffSession
} from "./session.service";

import { extractBearerToken } from "./auth.middleware";

export function createAuthController(
  prisma: PrismaClient
) {
  return {
    login: async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      res.setHeader("Cache-Control", "no-store");

      try {
        const session = await createStaffSession(
          prisma,
          req.body
        );

        if (!session) {
          res.status(401).json({
            status: "error",
            message: "Invalid credentials"
          });
          return;
        }

        res.status(200).json({
          status: "success",
          data: session
        });
      } catch (error) {
        next(error);
      }
    },

    logout: async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      res.setHeader("Cache-Control", "no-store");

      const token = extractBearerToken(
        req.headers.authorization
      );

      if (!token) {
        res.status(401).json({
          status: "error",
          message: "Authentication required"
        });
        return;
      }

      try {
        await revokeStaffSession(prisma, token);

        res.status(200).json({
          status: "success",
          message: "Logged out successfully"
        });
      } catch (error) {
        next(error);
      }
    },

    me: (
      _req: Request,
      res: Response
    ): void => {
      res.setHeader("Cache-Control", "no-store");

      if (!res.locals.staff) {
        res.status(401).json({
          status: "error",
          message: "Authentication required"
        });
        return;
      }

      res.status(200).json({
        status: "success",
        data: res.locals.staff
      });
    }
  };
}
