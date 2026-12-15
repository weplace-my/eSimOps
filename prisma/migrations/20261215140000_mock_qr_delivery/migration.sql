ALTER TABLE "orders" ADD COLUMN "deliveryToken" TEXT;
CREATE UNIQUE INDEX "orders_deliveryToken_key" ON "orders"("deliveryToken");

ALTER TABLE "order_units" ADD COLUMN "lpaString" TEXT;
