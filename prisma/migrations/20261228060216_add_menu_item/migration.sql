-- CreateTable
CREATE TABLE "MenuItem" (
    "id" SERIAL NOT NULL,
    "company" TEXT NOT NULL,
    "outlet" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fullPrice" INTEGER,
    "halfPrice" INTEGER,
    "station" TEXT NOT NULL,
    "timeSlot" TEXT,

    CONSTRAINT "MenuItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_company_code_key" ON "MenuItem"("company", "code");
