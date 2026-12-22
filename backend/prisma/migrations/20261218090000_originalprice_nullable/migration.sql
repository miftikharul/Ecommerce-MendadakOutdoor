-- Checkout belum mengisi OrderItem.originalPrice, jadi kolom ini tidak boleh NOT NULL.
-- Tanpa ini setiap pembuatan pesanan gagal dengan "Null constraint violation".
-- Aman dijalankan pada kolom yang sudah boleh kosong.
ALTER TABLE "OrderItem" ALTER COLUMN "originalPrice" DROP NOT NULL;
