CREATE TABLE "order_items" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderId" INTEGER NOT NULL,
    "variationId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL NOT NULL,
    "lineTotal" DECIMAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_items_variationId_fkey" FOREIGN KEY ("variationId") REFERENCES "listing_variations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "order_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "order_items_orderId_variationId_key" ON "order_items"("orderId", "variationId");
CREATE INDEX "order_items_productId_idx" ON "order_items"("productId");
CREATE INDEX "order_items_variationId_idx" ON "order_items"("variationId");

INSERT INTO "order_items" ("orderId", "variationId", "productId", "quantity", "unitPrice", "lineTotal")
SELECT "orderId", "variationId", "productId", COUNT(*), MIN("sellingPrice"), SUM("sellingPrice")
FROM "order_units"
GROUP BY "orderId", "variationId", "productId";

ALTER TABLE "order_units" ADD COLUMN "orderItemId" INTEGER REFERENCES "order_items" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "order_units"
SET "orderItemId" = (
    SELECT "order_items"."id"
    FROM "order_items"
    WHERE "order_items"."orderId" = "order_units"."orderId"
      AND "order_items"."variationId" = "order_units"."variationId"
    LIMIT 1
);

CREATE INDEX "order_units_orderItemId_idx" ON "order_units"("orderItemId");
