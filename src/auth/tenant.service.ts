import type { PrismaClient } from "../generated/prisma/client";

export interface TenantContext {
  companyId: string;
  outletId: string;
}

export async function findScopedOutlet(
  prisma: PrismaClient,
  tenant: TenantContext,
  outletId: string
) {
  if (!tenant.companyId || !tenant.outletId || !outletId) {
    return null;
  }

  if (outletId !== tenant.outletId) {
    return null;
  }

  return prisma.outlet.findFirst({
    where: {
      id: outletId,
      companyId: tenant.companyId,
      active: true,
      company: {
        active: true
      }
    },
    select: {
      id: true,
      companyId: true,
      code: true,
      name: true
    }
  });
}

export async function findScopedStation(
  prisma: PrismaClient,
  tenant: TenantContext,
  stationId: string
) {
  if (!tenant.companyId || !tenant.outletId || !stationId) {
    return null;
  }

  return prisma.station.findFirst({
    where: {
      id: stationId,
      outletId: tenant.outletId,
      active: true,
      outlet: {
        companyId: tenant.companyId,
        active: true,
        company: {
          active: true
        }
      }
    },
    select: {
      id: true,
      outletId: true,
      code: true,
      name: true
    }
  });
}
