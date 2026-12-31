import type {
  Request,
  Response,
  NextFunction
} from "express";

import type { PrismaClient } from "../generated/prisma/client";
import { verifyStaffSession } from "./session.service";

export function extractBearerToken(
  authorization: unknown
): string | null {
  if (typeof authorization !== "string") {
    return null;
  }

  const match = /^Bearer ([a-f0-9]{64})$/i.exec(
    authorization
  );

  if (!match || !/^[a-f0-9]{64}$/.test(match[1])) {
    return null;
  }

  return match[1];
}

export function requireAuthentication(
  prisma: PrismaClient
) {
  return async (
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
      const staff = await verifyStaffSession(
        prisma,
        token
      );

      if (!staff) {
        res.status(401).json({
          status: "error",
          message: "Invalid or expired session"
        });
        return;
      }

      res.locals.staff = staff;

      next();
    } catch (error) {
      next(error);
    }
  };
}
