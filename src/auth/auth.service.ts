import type { PrismaClient } from "../generated/prisma/client";
import { verifyPassword, hashPassword } from "./password";
import { randomBytes } from "node:crypto";

export interface LoginInput {
  companyCode: string;
  credentialId: string;
  password: string;
}

const dummyHash = hashPassword(
  randomBytes(32).toString("hex")
);

export async function authenticateStaff(
  prisma: PrismaClient,
  input: unknown
) {
  if (!input || typeof input !== "object") {
    return null;
  }

  const data = input as Partial<LoginInput>;

  if (
    typeof data.companyCode !== "string" ||
    typeof data.credentialId !== "string" ||
    typeof data.password !== "string"
  ) {
    return null;
  }

  const companyCode = data.companyCode.trim();
  const credentialId = data.credentialId.trim();

  if (
    !companyCode ||
    !credentialId ||
    !data.password ||
    companyCode.length > 100 ||
    credentialId.length > 200 ||
    Buffer.byteLength(data.password, "utf8") > 1024
  ) {
    return null;
  }

  const staff = await prisma.staff.findFirst({
    where: {
      credentialId,
      active: true,
      company: {
        code: companyCode,
        active: true
      },
      outlet: {
        active: true
      }
    },
    select: {
      id: true,
      name: true,
      companyId: true,
      outletId: true,
      role: true,
      passwordHash: true
    }
  });

  const validPassword = await verifyPassword(
    data.password,
    staff?.passwordHash ?? await dummyHash
  );

  if (!staff || !validPassword) {
    return null;
  }

  return {
    staffId: staff.id,
    name: staff.name,
    companyId: staff.companyId,
    outletId: staff.outletId,
    role: staff.role
  };
}
