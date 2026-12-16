# Revisi Toko: Varian, Diskon, WhatsApp, Zoom Foto, CI/CD

Tanggal: 2026-12-16
Status: draft, menunggu persetujuan

## Tujuan

Pemilik toko (Mendadak Outdoor) meminta lima revisi sebelum toko dibuka dan produk asli diinput:

1. Varian produk (pilihan seperti "Tenda", "Tenda + Alas", "Tenda Ultimate Pro").
2. Harga diskon per produk, dengan badge persen dan harga coret.
3. Foto produk bisa di-zoom saat diklik.
4. Tombol WhatsApp melayang di kanan bawah untuk bertanya, dengan nomor dan pesan yang bisa diubah admin dari dashboard.
5. Batas jumlah foto produk dilonggarkan.

Tambahan dari kami: pipeline CI/CD di GitHub Actions supaya build dites otomatis dan deploy ke VPS Hostinger berjalan lewat push ke `main`.

Mengapa sekarang: perubahan varian menyentuh database. Mengerjakannya sebelum ada data produk asli menghindari migrasi data dua kali.

## Bukan tujuan

- Jadwal diskon (tanggal mulai dan selesai). Diskon dihidupkan dan dimatikan manual.
- Foto per varian. Varian hanya teks.
- Stok gabungan untuk semua varian (satu stok bersama). Stok selalu per varian.
- Menghapus kolom lama `Product.variant`. Kolom dibiarkan agar migrasi tidak merusak data.
- Perubahan pembayaran, ongkir, tracking, atau login admin.
- Payment gateway.

## Kondisi sekarang (hasil membaca kode)

- Stack: backend Express + Prisma (PostgreSQL), frontend Next.js 16 (App Router) + Tailwind 4.
- `Product` punya satu `price`, satu `stock`, satu teks `variant`, dan `images` (maks. 5, dibatasi di `upload.array('images', 5)`, `MAX_PRODUCT_IMAGES`, dan UI admin).
- Tidak ada batas **minimal** foto di backend maupun admin. Yang ada hanya batas maksimal 5. Lihat pertanyaan terbuka nomor 1.
- Edit produk dengan foto baru mengganti seluruh `images`. Tidak ada cara membuang satu foto.
- Order (`createOrder`) mengambil harga dari database (`product.price`), bukan dari klien. Stok dicek terhadap `product.stock`. Stok baru dikurangi saat status berubah ke `PAID`, dengan klaim atomik `stockDeducted` dan `updateMany ... stock >= qty`. Pembatalan mengembalikan stok. Logika ini harus tetap utuh.
- Keranjang (`CartContext`, localStorage) mengidentifikasi item dengan `(id, variant)`, di mana `variant` adalah teks.
- Nomor WhatsApp admin ditulis langsung di kode (`checkout/page.tsx`: `adminPhone = "6281225530033"`).
- Admin punya tab-tab (`AdminTab` di `types/admin.ts`, `AdminHeader.tsx`).
- Repo belum punya test dan belum punya `.github/workflows`.

## Desain

### 1. Diskon

Data: `Product.discountPercent Float?` (null atau 0 = tidak diskon). Persen adalah sumber kebenaran.

Aturan harga, satu fungsi di backend (`utils/pricing.util.js`):

```
finalPrice(basePrice, percent) = percent ? Math.round(basePrice * (100 - percent) / 100) : basePrice
```

- Validasi: `0 < percent < 100` bila diisi.
- API produk mengembalikan `discountPercent`, `finalPrice`, dan untuk tiap varian `price` dan `finalPrice`. Frontend menampilkan angka dari API dan tidak menghitung sendiri.
- Form admin: dua kolom, "Diskon (%)" dan "Harga setelah diskon". Mengisi salah satu menghitung yang lain secara langsung di layar. Yang dikirim ke server hanya persen, **dengan presisi penuh (tidak dibulatkan ke dua desimal)**. Pembulatan dua desimal bisa menggeser harga akhir ribuan rupiah pada harga jutaan, sedangkan presisi penuh membuat `Math.round` mengembalikan harga yang diketik admin persis (pada produk tanpa varian).
- Tampilan: badge merah `-N%` (dibulatkan) di kartu produk, harga akhir besar dengan harga lama dicoret di halaman produk.
- Order memakai `finalPrice` yang dihitung server. `OrderItem.price` menyimpan harga satuan setelah diskon saat order dibuat, jadi mengubah diskon kemudian tidak mengubah order lama.
- Diskon berlaku ke semua varian produk dengan persentase yang sama.

### 2. Varian

Model baru:

```
model ProductVariant {
  id         String   @id @default(uuid())
  productId  String
  product    Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  name       String
  price      Int?     // null = ikut harga produk
  weight     Float?   // gram, null = ikut berat produk
  stock      Int      @default(0)
  sortOrder  Int      @default(0)
  @@unique([productId, name])
}
```

- `OrderItem` mendapat `variantId String?` (relasi opsional, `onDelete: SetNull`). `OrderItem.variant` (nama) tetap sebagai salinan nama saat order.
- Produk **tanpa** baris varian berperilaku persis seperti sekarang (satu harga, satu stok). Tidak ada migrasi data. Produk lama tidak diubah menjadi "Standard".
- Produk **dengan** varian: `Product.stock` diabaikan; stok tampil adalah jumlah stok varian. `Product.price` menjadi harga dasar untuk varian yang kolom harganya kosong, dan harga terendah dipakai untuk label "mulai dari".
- Admin: bagian "Varian" di form produk. Baris dengan nama, harga (opsional), berat (opsional), stok. Tombol tambah dan hapus baris. Dikirim sebagai JSON di field `variants` pada form multipart yang sudah ada, divalidasi dengan zod.
- Sinkronisasi saat edit: baris dengan `id` diperbarui, baris tanpa `id` dibuat, baris yang hilang dihapus. Varian yang sudah pernah dipesan (ada `OrderItem.variantId`) tidak boleh dihapus (HTTP 409, pesan: ubah stok jadi 0). Nama varian unik per produk.
- Halaman produk: tombol pilihan varian. Varian dengan stok 0 tampil dicoret dan tidak bisa dipilih. Harga dan stok di halaman mengikuti varian terpilih.
- Kartu produk: bila harga varian berbeda, tampil rentang `Rp230.000 – Rp485.000`.
- Tombol "keranjang" dan "beli langsung" di kartu produk (`ProductGrid`) untuk produk yang punya varian diganti menjadi "Pilih Varian" yang membuka halaman produk, karena varian belum dipilih (keputusan kami). Produk tanpa varian tidak berubah.
- Filter rentang harga dan urutan harga di katalog (`CatalogContainer`) memakai harga efektif terendah (setelah diskon, termasuk varian), bukan `product.price`.
- Daftar produk di admin menampilkan total stok semua varian dan jumlah varian. Produk dengan semua varian stok 0 tampil "Habis" di katalog.
- `prisma/seed.js` diperbarui dengan satu contoh produk bervarian dan berdiskon agar pengembangan lokal punya data uji.
- Keranjang menyimpan `variantId` selain nama. Identitas item menjadi `(productId, variantId)`. Keranjang lama di localStorage yang tidak punya `variantId` untuk produk yang kini punya varian akan ditolak server dengan pesan jelas, dan halaman keranjang menampilkan pesan agar memilih ulang.
- `createOrder`: untuk produk yang punya varian, `variantId` wajib dan harus milik produk itu. Harga = `finalPrice` varian, berat = berat varian atau produk, stok dicek ke varian. Untuk produk tanpa varian, alur lama.
- `updateOrderStatus`: agregasi kuantitas per `(productId, variantId)`. Item bervarian mengurangi dan mengembalikan `ProductVariant.stock`. Item tanpa varian mengurangi `Product.stock`. Klaim atomik `stockDeducted` dan pola `updateMany ... stock >= qty` dipertahankan. Bila varian sudah terhapus (`variantId` null pada order lama), pengembalian stok untuk baris itu dilewati.

### 3. Tombol WhatsApp dan Pengaturan

Model baru, satu baris:

```
model SiteSetting {
  id               Int     @id @default(1)
  whatsappNumber   String
  whatsappMessage  String
  whatsappEnabled  Boolean @default(true)
}
```

- Migrasi menyisipkan baris awal: nomor `6281225530033` (nomor yang sekarang ada di kode) dan pesan "Halo Mendadak Outdoor, saya mau tanya."
- Endpoint: `GET /api/settings` (publik, hanya tiga field di atas, tanpa rate limiter global karena dipanggil di tiap halaman) dan `PUT /api/settings` (`verifyAdmin`, nomor dinormalisasi dengan `normalizeWhatsApp`, validasi zod).
- Admin: tab baru "Pengaturan" dengan nomor, pesan awal, dan saklar tampil atau sembunyi.
- Frontend: komponen tombol hijau melayang di kanan bawah, dipasang di root layout, disembunyikan di `/admin`. Link `https://wa.me/<nomor>?text=<pesan>`. Di halaman produk, nama produk ditambahkan ke pesan ("... tentang <nama produk>").
- Halaman checkout memakai nomor yang sama dari pengaturan, menggantikan nomor yang ditulis di kode. Bila pengambilan pengaturan gagal, tombol melayang tidak ditampilkan dan checkout memakai nomor bawaan di kode sebagai cadangan.

### 4. Zoom foto

Komponen lightbox buatan sendiri, tanpa dependensi baru. Klik foto utama membuka tampilan layar penuh. Ada tombol tutup, tombol Esc, panah kiri-kanan (dan geser di layar sentuh) untuk berpindah foto, dan klik pada foto untuk memperbesar 2x. Fokus keyboard dijaga di dalam lightbox dan `aria-label` diberikan.

### 5. Batas foto

Batas maksimal naik dari 5 ke **20** foto per produk (keputusan kami, lihat pertanyaan terbuka nomor 1). Perlu diubah di tiga tempat yang kini terpisah (`upload.array`, `MAX_PRODUCT_IMAGES` backend, `MAX_PRODUCT_IMAGES` frontend). Sebaiknya satu konstanta per sisi. Batas ukuran 5 MB per file tetap. Aturan Nginx di VPS (`client_max_body_size`) dinaikkan dari 25m ke 120m agar 20 foto tidak ditolak.

### 6. CI/CD (ditunda, 2026-12-16)

Pemilik proyek memutuskan CI/CD tidak dikerjakan sekarang. Pengguna akan push ke GitHub supaya pemilik repo yang mengecek. Rancangan di bawah dipertahankan untuk nanti.

- `.github/workflows/ci.yml`, berjalan pada pull request dan push ke `main`:
  - Service PostgreSQL. `npm ci`, `npx prisma generate`, `npx prisma migrate deploy` ke database kosong (memastikan semua migrasi, termasuk yang baru, berjalan dari nol), `node --test`, `node --check server.js`.
  - Frontend: `npm ci`, `npm run lint`, `npm run build` dengan `NEXT_PUBLIC_API_URL` contoh.
- `.github/workflows/deploy.yml`, hanya push ke `main` setelah CI lolos: SSH ke VPS lewat `appleboy/ssh-action@v1.2.0`, `git fetch` dan `reset --hard origin/main`, `npm ci`, `prisma migrate deploy`, build frontend, `pm2 reload`. Secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`.
- `deploy.yml` baru bisa dicoba penuh setelah VPS aktif dan secrets terpasang. `ci.yml` bisa dites segera.
- Branch protection di `main` (CI wajib lolos) diatur pemilik repo di GitHub.

## Pengujian

- Repo belum punya test. Backend memakai test runner bawaan Node (`node --test`), tanpa dependensi baru.
- Unit test: `finalPrice` (pembulatan, persen null, persen pecahan), normalisasi varian dari form.
- Test integrasi terhadap PostgreSQL nyata (service di CI): buat order dengan varian, harga diskon tersimpan di `OrderItem.price`, stok varian berkurang saat `PAID`, kembali saat `CANCELLED`, klaim ganda ditolak (409), stok kurang ditolak (400), produk tanpa varian tidak berubah perilakunya.
- Frontend: lint dan build di CI. Zoom, varian, dan tombol WhatsApp dicoba manual di browser (desktop dan lebar HP) karena repo belum punya test UI.

## Keputusan yang diserahkan ke pembangun

- Nama berkas, struktur komponen, dan gaya visual lightbox serta bagian varian, mengikuti gaya komponen yang sudah ada (tema gelap, aksen oranye).
- Susunan migrasi (satu atau beberapa), selama berjalan dari database kosong dan dari database berisi data sekarang.
- Gaya komentar mengikuti berkas di sekitarnya.

## Keputusan kami (mohon dicek)

- Produk lama tidak diubah menjadi varian "Standard".
- Persen diskon adalah sumber kebenaran, dikirim dengan presisi penuh.
- Produk bervarian: tombol kartu menjadi "Pilih Varian".
- Varian yang sudah pernah dipesan tidak bisa dihapus (409).
- Batas foto 20, bukan tanpa batas.
- Lightbox buatan sendiri, tanpa pustaka tambahan.
- Pesan WhatsApp di halaman produk otomatis menyebut nama produk.
- Berat opsional per varian ditambahkan karena memengaruhi ongkir.

## Pertanyaan untuk pemilik toko (sudah dijawab 2026-12-16)

1. "Gausah ada minimal batas foto": kode tidak punya batas minimal, hanya maksimal 5. Diartikan sebagai "jangan dibatasi 5 foto". Jawaban: 20 foto cukup.
2. Berat berbeda per varian untuk ongkir: disetujui, berat opsional per varian dipakai.
