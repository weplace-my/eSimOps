-- CreateTable
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "productCode" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "productType" TEXT NOT NULL,
    "countryCodes" TEXT NOT NULL,
    "netPrice" DECIMAL NOT NULL,
    "usagePeriod" INTEGER NOT NULL,
    "validityPeriod" INTEGER NOT NULL,
    "highSpeed" TEXT,
    "dataTotal" INTEGER,
    "dataUnit" TEXT,
    "activeType" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Product_productCode_key" ON "Product"("productCode");
