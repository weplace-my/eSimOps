ALTER TABLE "platform_configs" ADD COLUMN "commissionPercent" DECIMAL NOT NULL DEFAULT 0.00;
ALTER TABLE "orders" ADD COLUMN "commissionPercent" DECIMAL NOT NULL DEFAULT 0.00;
