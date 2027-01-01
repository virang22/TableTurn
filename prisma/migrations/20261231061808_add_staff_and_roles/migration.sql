/*
  Warnings:

  - A unique constraint covering the columns `[companyId,id]` on the table `Outlet` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('ADMINISTRATOR', 'OUTLET_MANAGER', 'WAITER', 'CASHIER', 'KITCHEN', 'BANQUET_DESK', 'VIEWER');

-- CreateTable
CREATE TABLE "Staff" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "StaffRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Staff_companyId_outletId_idx" ON "Staff"("companyId", "outletId");

-- CreateIndex
CREATE UNIQUE INDEX "Staff_companyId_credentialId_key" ON "Staff"("companyId", "credentialId");

-- CreateIndex
CREATE UNIQUE INDEX "Outlet_companyId_id_key" ON "Outlet"("companyId", "id");

-- AddForeignKey
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_companyId_outletId_fkey" FOREIGN KEY ("companyId", "outletId") REFERENCES "Outlet"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
