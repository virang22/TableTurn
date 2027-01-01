import type { PrismaClient } from "../generated/prisma/client";
import { authenticateStaff } from "./auth.service";
import {
  createSessionToken,
  hashSessionToken
} from "./session";

export async function createStaffSession(
  prisma: PrismaClient,
  input: unknown
) {
  const staff = await authenticateStaff(prisma, input);

  if (!staff) {
    return null;
  }

  const session = createSessionToken();

  await prisma.staffSession.create({
    data: {
      staffId: staff.staffId,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt
    }
  });

  return {
    token: session.token,
    expiresAt: session.expiresAt,
    staff
  };
}

export async function verifyStaffSession(
  prisma: PrismaClient,
  token: string
) {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return null;
  }

  const session = await prisma.staffSession.findFirst({
    where: {
      tokenHash: hashSessionToken(token),
      revokedAt: null,
      expiresAt: {
        gt: new Date()
      },
      staff: {
        active: true,
        company: {
          active: true
        },
        outlet: {
          active: true
        }
      }
    },
    select: {
      staff: {
        select: {
          id: true,
          name: true,
          companyId: true,
          outletId: true,
          role: true
        }
      }
    }
  });

  if (!session) {
    return null;
  }

  return {
    staffId: session.staff.id,
    name: session.staff.name,
    companyId: session.staff.companyId,
    outletId: session.staff.outletId,
    role: session.staff.role
  };
}

export async function revokeStaffSession(
  prisma: PrismaClient,
  token: string
): Promise<boolean> {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return false;
  }

  const result = await prisma.staffSession.updateMany({
    where: {
      tokenHash: hashSessionToken(token),
      revokedAt: null
    },
    data: {
      revokedAt: new Date()
    }
  });

  return result.count > 0;
}
