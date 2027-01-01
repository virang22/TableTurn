BEGIN;
-- Default false: actual Nihari menu mapping requires team/client verification.
ALTER TABLE "MenuItem" ADD COLUMN "nihariStockEnabled" BOOLEAN NOT NULL DEFAULT false;
CREATE TYPE "NihariHoldStatus" AS ENUM ('HELD', 'CANCELLED', 'NO_SHOW', 'FULFILLED');
CREATE TABLE "NihariStock" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "menuItemId" INTEGER NOT NULL,
    "serviceDate" DATE NOT NULL,
    "plannedPortions" INTEGER NOT NULL,
    "availablePortions" INTEGER NOT NULL,
    "reservedPortions" INTEGER NOT NULL DEFAULT 0,
    "soldPortions" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NihariStock_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "NihariStock_balance_check" CHECK (
        "plannedPortions" > 0 AND "availablePortions" >= 0 AND "reservedPortions" >= 0 AND "soldPortions" >= 0
        AND "availablePortions"::bigint + "reservedPortions"::bigint + "soldPortions"::bigint = "plannedPortions"::bigint
    ),
    CONSTRAINT "NihariStock_friday_check" CHECK (EXTRACT(ISODOW FROM "serviceDate") = 5)
);
CREATE TABLE "NihariHold" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "menuItemId" INTEGER NOT NULL,
    "bookingRef" TEXT NOT NULL,
    "bookedAt" TIMESTAMP(3) NOT NULL,
    "portions" INTEGER NOT NULL,
    "status" "NihariHoldStatus" NOT NULL DEFAULT 'HELD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    CONSTRAINT "NihariHold_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "NihariHold_portions_check" CHECK ("portions" > 0),
    CONSTRAINT "NihariHold_closed_check" CHECK (("status" = 'HELD') = ("closedAt" IS NULL))
);
CREATE UNIQUE INDEX "NihariStock_companyId_outletId_menuItemId_serviceDate_key" ON "NihariStock"("companyId","outletId","menuItemId","serviceDate");
CREATE UNIQUE INDEX "NihariStock_companyId_outletId_menuItemId_id_key" ON "NihariStock"("companyId","outletId","menuItemId","id");
CREATE INDEX "NihariStock_companyId_outletId_serviceDate_idx" ON "NihariStock"("companyId","outletId","serviceDate");
CREATE UNIQUE INDEX "NihariHold_companyId_outletId_menuItemId_bookingRef_key" ON "NihariHold"("companyId","outletId","menuItemId","bookingRef");
CREATE INDEX "NihariHold_companyId_outletId_bookedAt_status_idx" ON "NihariHold"("companyId","outletId","bookedAt","status");
CREATE INDEX "NihariHold_stockId_idx" ON "NihariHold"("stockId");
ALTER TABLE "NihariStock" ADD CONSTRAINT "NihariStock_companyId_outletId_menuItemId_fkey" FOREIGN KEY ("companyId","outletId","menuItemId") REFERENCES "MenuItem"("companyId","outletId","id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "NihariHold" ADD CONSTRAINT "NihariHold_companyId_outletId_menuItemId_stockId_fkey" FOREIGN KEY ("companyId","outletId","menuItemId","stockId") REFERENCES "NihariStock"("companyId","outletId","menuItemId","id") ON DELETE RESTRICT ON UPDATE RESTRICT;
COMMIT;
