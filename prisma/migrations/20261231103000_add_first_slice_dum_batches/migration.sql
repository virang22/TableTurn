BEGIN;
CREATE UNIQUE INDEX "MenuItem_companyId_outletId_id_key" ON "MenuItem"("companyId","outletId","id");
CREATE UNIQUE INDEX "Order_companyId_outletId_id_key" ON "Order"("companyId","outletId","id");
CREATE TABLE "DumBatch" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "companyId" TEXT NOT NULL,
 "outletId" TEXT NOT NULL,
 "menuItemId" INTEGER NOT NULL,
 "capacityTenths" INTEGER NOT NULL,
 "remainingTenths" INTEGER NOT NULL,
 "open" BOOLEAN NOT NULL DEFAULT true,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "DumBatch_stock_check" CHECK ("capacityTenths">0 AND "remainingTenths">=0 AND "remainingTenths"<="capacityTenths"),
 CONSTRAINT "DumBatch_companyId_outletId_menuItemId_fkey" FOREIGN KEY ("companyId","outletId","menuItemId") REFERENCES "MenuItem"("companyId","outletId","id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "DumBatch_companyId_outletId_id_key" ON "DumBatch"("companyId","outletId","id");
CREATE INDEX "DumBatch_companyId_outletId_menuItemId_open_idx" ON "DumBatch"("companyId","outletId","menuItemId","open");
CREATE TABLE "OrderBatchAllocation" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "companyId" TEXT NOT NULL,
 "outletId" TEXT NOT NULL,
 "orderId" TEXT NOT NULL,
 "batchId" TEXT NOT NULL,
 "unitsTenths" INTEGER NOT NULL CHECK ("unitsTenths">0),
 CONSTRAINT "OrderBatchAllocation_companyId_outletId_orderId_fkey" FOREIGN KEY ("companyId","outletId","orderId") REFERENCES "Order"("companyId","outletId","id") ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT "OrderBatchAllocation_companyId_outletId_batchId_fkey" FOREIGN KEY ("companyId","outletId","batchId") REFERENCES "DumBatch"("companyId","outletId","id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "OrderBatchAllocation_orderId_batchId_key" ON "OrderBatchAllocation"("orderId","batchId");
CREATE INDEX "OrderBatchAllocation_batchId_idx" ON "OrderBatchAllocation"("batchId");
COMMIT;
