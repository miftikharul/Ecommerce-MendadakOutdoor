-- Align Product.discountPercent with Prisma Float
ALTER TABLE "Product"
ALTER COLUMN "discountPercent"
TYPE DOUBLE PRECISION
USING "discountPercent"::DOUBLE PRECISION;