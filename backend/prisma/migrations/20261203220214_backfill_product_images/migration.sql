UPDATE "Product"
SET images = ARRAY[image]
WHERE image IS NOT NULL
  AND cardinality(images) = 0;
