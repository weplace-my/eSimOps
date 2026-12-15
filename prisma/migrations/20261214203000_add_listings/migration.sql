-- CreateTable
CREATE TABLE "platform_configs" (
    "platform" TEXT NOT NULL PRIMARY KEY,
    "markup" DECIMAL NOT NULL DEFAULT 1.50,
    "exchangeRate" DECIMAL NOT NULL DEFAULT 4.00,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "listings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "groupKey" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "productType" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "listing_variations" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "listingId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "dataAllowance" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "defaultPrice" DECIMAL NOT NULL,
    "overridePrice" DECIMAL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "listing_variations_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "listings" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "listing_variations_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "listings_groupKey_key" ON "listings"("groupKey");

-- CreateIndex
CREATE INDEX "listings_platform_country_productType_idx" ON "listings"("platform", "country", "productType");

-- CreateIndex
CREATE INDEX "listing_variations_listingId_idx" ON "listing_variations"("listingId");

-- CreateIndex
CREATE UNIQUE INDEX "listing_variations_platform_productId_key" ON "listing_variations"("platform", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "listing_variations_listingId_dataAllowance_days_key" ON "listing_variations"("listingId", "dataAllowance", "days");

