/*
  Warnings:

  - A unique constraint covering the columns `[companyId,outletId,id]` on the table `Staff` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "OrderSource" AS ENUM ('counter', 'captain', 'table_qr', 'order_desk');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'preparing', 'ready', 'served', 'cancelled');

-- CreateEnum
CREATE TYPE "PlateSize" AS ENUM ('full', 'half');

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "source" "OrderSource" NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'pending',
    "total" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "plateSize" "PlateSize" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "subtotal" INTEGER NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Order_companyId_outletId_createdAt_idx" ON "Order"("companyId", "outletId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_companyId_outletId_status_idx" ON "Order"("companyId", "outletId", "status");

-- CreateIndex
CREATE INDEX "Order_staffId_idx" ON "Order"("staffId");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "Staff_companyId_outletId_id_key" ON "Staff"("companyId", "outletId", "id");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_companyId_outletId_fkey" FOREIGN KEY ("companyId", "outletId") REFERENCES "Outlet"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_companyId_outletId_staffId_fkey" FOREIGN KEY ("companyId", "outletId", "staffId") REFERENCES "Staff"("companyId", "outletId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Order total must be non-negative
ALTER TABLE "Order"
ADD CONSTRAINT "Order_total_nonnegative"
CHECK ("total" >= 0);

-- Order item quantity must be positive
ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_quantity_positive"
CHECK ("quantity" > 0);

-- Unit price must be non-negative
ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_unitPrice_nonnegative"
CHECK ("unitPrice" >= 0);

-- Subtotal must be non-negative
ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_subtotal_nonnegative"
CHECK ("subtotal" >= 0);

-- Subtotal must match quantity multiplied by unit price
ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_subtotal_correct"
CHECK ("subtotal"::bigint = "quantity"::bigint * "unitPrice"::bigint);

