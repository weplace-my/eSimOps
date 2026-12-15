ALTER TABLE "refunds" ADD COLUMN "previousOrderStatus" TEXT NOT NULL DEFAULT 'PENDING';

UPDATE "refunds" SET "status" = 'REFUNDED' WHERE "status" = 'RECORDED';
