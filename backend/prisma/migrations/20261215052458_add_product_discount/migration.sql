-- Add discount fields to Product
ALTER TABLE "Product"
ADD COLUMN "discountPercent" INTEGER,
ADD COLUMN "discountStartsAt" TIMESTAMP(3),
ADD COLUMN "discountEndsAt" TIMESTAMP(3);

-- Add discount snapshot fields to OrderItem
ALTER TABLE "OrderItem"
ADD COLUMN "originalPrice" INTEGER,
ADD COLUMN "discountPercent" INTEGER;

-- Preserve historical order prices
UPDATE "OrderItem"
SET "originalPrice" = "price";

-- Make originalPrice required after backfilling existing records
ALTER TABLE "OrderItem"
ALTER COLUMN "originalPrice" SET NOT NULL;