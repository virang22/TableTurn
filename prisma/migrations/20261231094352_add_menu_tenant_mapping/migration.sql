-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN     "companyId" TEXT,
ADD COLUMN     "outletId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_companyId_outletId_code_key" ON "MenuItem"("companyId", "outletId", "code");

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_companyId_outletId_fkey" FOREIGN KEY ("companyId", "outletId") REFERENCES "Outlet"("companyId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Require both tenant IDs or neither
ALTER TABLE "MenuItem"
ADD CONSTRAINT "MenuItem_tenant_mapping_complete"
CHECK (
  ("companyId" IS NULL AND "outletId" IS NULL)
  OR
  ("companyId" IS NOT NULL AND "outletId" IS NOT NULL)
);
