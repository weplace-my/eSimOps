-- CreateTable
CREATE TABLE "marketplace_price_updates" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "variationId" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "price" DECIMAL NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "status" TEXT NOT NULL DEFAULT 'MOCK_SENT',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "marketplace_price_updates_variationId_fkey" FOREIGN KEY ("variationId") REFERENCES "listing_variations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "marketplace_price_updates_variationId_idx" ON "marketplace_price_updates"("variationId");

