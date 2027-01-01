import type {
  Request,
  Response,
  NextFunction
} from "express";

import type { StaffRole } from "../generated/prisma/client";

export function requireRoles(
  ...allowedRoles: StaffRole[]
) {
  return (
    _req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const staff = res.locals.staff;

    if (!staff) {
      res.status(401).json({
        status: "error",
        message: "Authentication required"
      });
      return;
    }

    if (!allowedRoles.includes(staff.role)) {
      res.status(403).json({
        status: "error",
        message: "Access denied"
      });
      return;
    }

    next();
  };
}
