ALTER TABLE "order_units" ADD COLUMN "fulfillmentStatus" TEXT NOT NULL DEFAULT 'PENDING';

CREATE TABLE "refunds" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderId" INTEGER NOT NULL,
    "buyerRefundAmount" DECIMAL NOT NULL,
    "providerCreditUsd" DECIMAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECORDED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "refunds_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "refunds_orderId_key" ON "refunds"("orderId");
