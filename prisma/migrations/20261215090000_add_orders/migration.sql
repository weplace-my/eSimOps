-- CreateTable
CREATE TABLE "orders" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderNumber" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "externalOrderId" TEXT NOT NULL,
    "buyerName" TEXT NOT NULL,
    "buyerEmail" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "totalPrice" DECIMAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "order_units" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderId" INTEGER NOT NULL,
    "variationId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "unitNumber" INTEGER NOT NULL,
    "sellingPrice" DECIMAL NOT NULL,
    "costUsd" DECIMAL NOT NULL,
    "exchangeRate" DECIMAL NOT NULL,
    "providerStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "providerOrderNo" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "iccid" TEXT,
    "activationCode" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_units_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_units_variationId_fkey" FOREIGN KEY ("variationId") REFERENCES "listing_variations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_units_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_orderNumber_key" ON "orders"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "orders_externalOrderId_key" ON "orders"("externalOrderId");

-- CreateIndex
CREATE INDEX "orders_channel_createdAt_idx" ON "orders"("channel", "createdAt");

-- CreateIndex
CREATE INDEX "orders_status_idx" ON "orders"("status");

-- CreateIndex
CREATE UNIQUE INDEX "order_units_providerOrderNo_key" ON "order_units"("providerOrderNo");

-- CreateIndex
CREATE UNIQUE INDEX "order_units_idempotencyKey_key" ON "order_units"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "order_units_iccid_key" ON "order_units"("iccid");

-- CreateIndex
CREATE INDEX "order_units_providerStatus_idx" ON "order_units"("providerStatus");

-- CreateIndex
CREATE UNIQUE INDEX "order_units_orderId_variationId_unitNumber_key" ON "order_units"("orderId", "variationId", "unitNumber");

