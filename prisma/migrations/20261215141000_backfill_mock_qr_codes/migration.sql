UPDATE "orders"
SET "deliveryToken" = lower(hex(randomblob(16)))
WHERE "deliveryToken" IS NULL;

UPDATE "order_units"
SET "activationCode" = 'MOCK-' || upper(hex(randomblob(16)))
WHERE "activationCode" IS NULL
  AND "providerStatus" != 'FAILED'
  AND "fulfillmentStatus" != 'REFUNDED';

UPDATE "order_units"
SET "lpaString" = 'LPA:1$mock.smdp.example$' || "activationCode"
WHERE "lpaString" IS NULL
  AND "activationCode" IS NOT NULL
  AND "providerStatus" != 'FAILED'
  AND "fulfillmentStatus" != 'REFUNDED';
