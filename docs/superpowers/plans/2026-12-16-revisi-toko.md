# Revisi Toko Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (dikerjakan langsung di sesi ini, tanpa subagent, sesuai permintaan pemilik proyek). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambah varian produk, diskon per produk, tombol WhatsApp yang diatur dari admin, zoom foto, dan batas foto 20 ke toko Mendadak Outdoor.

**Architecture:** Backend Express + Prisma mendapat model `ProductVariant` dan `SiteSetting`, kolom `Product.discountPercent`, dan `OrderItem.variantId`. Semua perhitungan harga ada di satu util backend, dan frontend hanya menampilkan angka dari API. Frontend Next.js mendapat komponen lightbox, tombol WhatsApp, dan editor varian di admin.

**Tech Stack:** Node 22, Express 4, Prisma 5 (PostgreSQL), zod 4, Next.js 16, React 19, Tailwind 4, test runner bawaan Node (`node --test`).

**Spec:** `docs/superpowers/specs/2026-12-16-revisi-toko-design.md`

## Global Constraints

- Persen diskon: `0 < discountPercent < 100`, disimpan sebagai Float **tanpa dibulatkan**. `finalPrice = Math.round(base * (100 - percent) / 100)`.
- Maksimal foto per produk: **20**, ukuran per file tetap 5 MB. Satu konstanta per sisi (backend dan frontend).
- Nomor WhatsApp bawaan: `6281225530033`. Pesan bawaan: `Halo Mendadak Outdoor, saya mau tanya.`
- Produk tanpa varian harus berperilaku persis seperti sebelumnya.
- Kolom lama `Product.variant` tidak dihapus.
- Teks antarmuka dalam bahasa Indonesia, tema gelap dengan aksen oranye mengikuti komponen yang ada.
- Komentar kode mengikuti gaya berkas di sekitarnya.
- Tidak ada atribusi Claude/Anthropic di pesan commit. Commit hanya lokal di branch `feat/revisi-toko`, tidak ada push dan tidak ada merge ke `main`.
- CI/CD (GitHub Actions) **ditunda**, bukan bagian rencana ini.

## Review Focus

Input yang tidak disebut spec tapi mungkin dihadapi, dan perilaku yang wajar:

1. Harga dasar sangat kecil dengan diskon 99%: hasil tidak boleh 0 (dibulatkan ke minimal Rp 1). Dites di Task 1.
2. Order dengan `variantId` milik produk lain atau tanpa `variantId` untuk produk bervarian: ditolak 400. Dites di Task 4.
3. Dua baris keranjang dengan varian yang sama yang jumlah totalnya melebihi stok: ditolak 400. Dites di Task 4.
4. Admin mengirim nama varian kembar (beda huruf besar-kecil) atau JSON `variants` rusak: 400 dengan pesan jelas, bukan 500. Dites di Task 3.
5. `PUT /api/settings` tanpa login atau nomor tidak valid: 401 atau 400. `GET /api/settings` hanya mengembalikan tiga field. Dites di Task 5.

---

## Task 0: Infrastruktur test dan `app.js`

**Files:**
- Create: `backend/app.js`, `backend/test/helpers.js`, `backend/test/smoke.test.js`
- Modify: `backend/server.js`, `backend/package.json` (script `"test": "node --test test/"`)
- Create (lokal, tidak di-commit): `.superpowers/sdd/progress.md` (ledger), tambahkan `.superpowers/` ke `.git/info/exclude`

**Interfaces:**
- Produces: `backend/app.js` mengekspor `app` (Express, tanpa `listen`). `server.js` hanya `require('./app')` lalu `listen(PORT)`.
- Produces: `test/helpers.js` mengekspor `startApp(): Promise<{ baseUrl: string, close(): Promise<void> }>`, `resetDb(): Promise<void>`, `adminToken(): string`, `prisma`.

- [ ] **Step 1:** Siapkan database uji. Minta izin pengguna dulu sebelum menyalakan apa pun, lalu jalankan PostgreSQL lewat Docker (`mendadak_test`, port bebas) atau pakai Postgres yang sudah ada. Catat `TEST_DATABASE_URL` di ledger. Terapkan migrasi: `DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy` (di `backend/`, setelah `npm ci`).
- [ ] **Step 2: Tulis test gagal** `test/smoke.test.js`: `GET /api/products` pada app hasil `startApp()` mengembalikan 200 dan array kosong setelah `resetDb()`.
- [ ] **Step 3: Jalankan** `npm test` dan pastikan gagal (`app.js` belum ada).
- [ ] **Step 4: Implementasi.** Pindahkan wiring dari `server.js` ke `app.js` tanpa mengubah perilaku. `helpers.js` mengatur `process.env.DATABASE_URL = TEST_DATABASE_URL`, `JWT_SECRET='test-secret'`, `ALLOWED_ORIGINS='http://localhost:3000'` sebelum `require` modul lain. `resetDb` menolak berjalan bila nama database tidak berakhiran `_test`, lalu menghapus tabel dalam urutan aman FK (`orderItem`, `order`, `productVariant`, `product`, `brand`, `category`, `siteSetting`). `adminToken` menandatangani JWT dengan format yang dibaca `middlewares/auth.middleware.js` (baca berkas itu untuk payload yang benar).
- [ ] **Step 5: Jalankan** `npm test`, harus lulus. Jalankan `node --check server.js`.
- [ ] **Step 6: Commit** `chore: add test runner and extract express app`

## Task 1: Util harga

**Files:**
- Create: `backend/utils/pricing.util.js`, `backend/test/pricing.test.js`

**Interfaces:**
- Produces:
  - `finalPrice(basePrice: number, discountPercent: number | null | undefined): number`
  - `decorateProduct(product): DecoratedProduct`. Input: baris Prisma `Product` dengan `variants` (array `ProductVariant`, boleh kosong). Output: semua field input ditambah `hasVariants: boolean`, `finalPrice: number` (harga dasar produk setelah diskon), `minFinalPrice: number`, `maxFinalPrice: number`, `totalStock: number` (jumlah stok varian bila ada varian, selain itu `stock`), dan tiap varian ditambah `unitPrice: number` (`variant.price ?? product.price`), `finalPrice: number`, `unitWeight: number` (`variant.weight ?? product.weight`). Varian diurutkan menurut `sortOrder` lalu `name`.

- [ ] **Step 1: Tulis test gagal** (`node:test`, `assert`):
  - `finalPrice(21309000, 100 * (1 - 9000000/21309000))` sama persis `9000000`.
  - `finalPrice(100000, 49)` sama `51000`. `finalPrice(100000, null)` dan `finalPrice(100000, 0)` sama `100000`.
  - `finalPrice(1, 99)` sama `1` (tidak pernah 0).
  - `decorateProduct` pada produk tanpa varian: `hasVariants` false, `minFinalPrice === maxFinalPrice === finalPrice`, `totalStock === stock`.
  - `decorateProduct` pada produk dengan dua varian (harga `null` dan `485000`, produk `price: 230000`, diskon 50): `minFinalPrice` 115000, `maxFinalPrice` 242500, `totalStock` jumlah stok varian, varian pertama `unitPrice` 230000.
- [ ] **Step 2: Jalankan** `npm test -- test/pricing.test.js`, harus gagal.
- [ ] **Step 3: Implementasi** kedua fungsi di `utils/pricing.util.js`. `finalPrice` mengembalikan `Math.max(1, Math.round(...))` hanya bila `basePrice > 0` dan persen valid; selain itu mengembalikan `basePrice`.
- [ ] **Step 4: Jalankan** test, harus lulus.
- [ ] **Step 5: Commit** `feat: add pricing util for discounts and variants`

## Task 2: Skema database dan migrasi

**Files:**
- Modify: `backend/prisma/schema.prisma`
- Create: `backend/prisma/migrations/<timestamp>_varian_diskon_pengaturan/migration.sql` (dibuat oleh `prisma migrate dev --create-only`)

**Interfaces:**
- Produces: `Product.discountPercent Float?`, `Product.variants ProductVariant[]`, model `ProductVariant` (id, productId, name, price Int?, weight Float?, stock Int @default(0), sortOrder Int @default(0), `@@unique([productId, name])`, relasi `onDelete: Cascade`), `OrderItem.variantId String?` dengan relasi opsional `onDelete: SetNull`, model `SiteSetting` (id Int @id @default(1), whatsappNumber String, whatsappMessage String, whatsappEnabled Boolean @default(true)).

- [ ] **Step 1:** Ubah `schema.prisma` sesuai Interfaces. Buat migrasi dengan `npx prisma migrate dev --create-only --name varian_diskon_pengaturan` terhadap database pengembangan lokal (bukan database uji).
- [ ] **Step 2:** Tambahkan ke akhir `migration.sql` pernyataan `INSERT INTO "SiteSetting" ("id","whatsappNumber","whatsappMessage","whatsappEnabled") VALUES (1,'6281225530033','Halo Mendadak Outdoor, saya mau tanya.',true) ON CONFLICT ("id") DO NOTHING;`
- [ ] **Step 3: Verifikasi dari nol:** `DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate reset --force --skip-seed`, lalu `npx prisma migrate deploy`. Keduanya sukses. Verifikasi pada database berisi data lama (produk dan order contoh dibuat sebelum migrasi): data tetap ada.
- [ ] **Step 4:** `npx prisma generate`, lalu `npm test` (smoke harus tetap lulus).
- [ ] **Step 5: Commit** `feat(db): add variants, discount, order variant id and site settings`

## Task 3: API produk (varian, diskon, batas foto)

**Files:**
- Create: `backend/schemas/product.schema.js`, `backend/test/product.test.js`
- Modify: `backend/controllers/product.controller.js`, `backend/routes/product.routes.js`, `backend/middlewares/upload.middleware.js`, `backend/middlewares/error.middleware.js` (hanya jika pesan batas foto menyebut angka)

**Interfaces:**
- Consumes: `decorateProduct`, `finalPrice` (Task 1); model baru (Task 2).
- Produces:
  - `upload.middleware.js` mengekspor `MAX_PRODUCT_IMAGES = 20`. Dipakai `upload.array('images', MAX_PRODUCT_IMAGES)` dan `processUploadedImages`.
  - `schemas/product.schema.js`: `parseVariantsField(raw: unknown): VariantInput[] | undefined` (undefined bila field tidak dikirim, melempar `ZodError` bila rusak) dengan `VariantInput = { id?: string, name: string, price: number | null, weight: number | null, stock: number }`, nama di-trim dan unik tanpa membedakan huruf; `parseDiscountField(raw: unknown): number | null | undefined` (undefined = tidak dikirim, string kosong = null, selain itu angka dengan `0 < n < 100`).
  - `GET /api/products` dan `GET /api/products/:id` mengembalikan hasil `decorateProduct`.
  - `POST` dan `PUT /api/products` menerima field multipart `variants` (JSON string) dan `discountPercent`. Kesalahan validasi menjawab 400 dengan `{ error }` berbahasa Indonesia.
  - `PUT` menyinkronkan varian: `id` ada → update, tanpa `id` → buat, hilang dari daftar → hapus. Varian yang punya `OrderItem` tidak boleh dihapus: 409 `{ error: 'Varian "<nama>" sudah pernah dipesan. Ubah stoknya menjadi 0 saja.' }`, dan seluruh perubahan produk dibatalkan (transaksi).

- [ ] **Step 1: Tulis test gagal** di `product.test.js` (login admin lewat `adminToken()`, kirim `multipart/form-data` dengan `FormData` bawaan Node):
  - `POST` produk dengan `variants=[{"name":"Tenda","price":null,"weight":null,"stock":3},{"name":"Tenda + Alas","price":485000,"weight":null,"stock":2}]`, `price=230000`, `discountPercent=50` → 201; `GET /api/products/:id` mengembalikan `minFinalPrice` 115000, `maxFinalPrice` 242500, `totalStock` 5.
  - Nama varian kembar `["Tenda","tenda"]` → 400. `variants=not-json` → 400. `discountPercent=100` → 400 dan `discountPercent=0` → tidak ada diskon.
  - `PUT` dengan `discountPercent=''` menghapus diskon (null). `PUT` tanpa field `variants` tidak mengubah varian. `PUT variants=[]` menghapus semua varian bila tidak pernah dipesan.
  - Varian yang pernah dipesan (buat `OrderItem` langsung lewat `prisma`) dihapus lewat `PUT` → 409 dan varian masih ada.
  - Mengunggah 21 foto → 400 atau 413 dengan pesan batas (bukan 500). Mengunggah 20 foto kecil (PNG 1x1) → 201 dan `images.length === 20`.
- [ ] **Step 2: Jalankan** `npm test -- test/product.test.js`, harus gagal.
- [ ] **Step 3: Implementasi** schema, controller, dan konstanta foto. Sinkronisasi varian dan pembaruan produk dalam satu `prisma.$transaction`. Hapus definisi `MAX_PRODUCT_IMAGES` ganda di controller dan routes, pakai satu dari `upload.middleware.js`. Ubah pesan di `error.middleware.js` bila perlu agar benar untuk 20.
- [ ] **Step 4: Jalankan** seluruh `npm test`, harus lulus.
- [ ] **Step 5: Commit** `feat(api): variants, discount and 20-photo limit on products`

## Task 4: Order dengan varian dan diskon

**Files:**
- Modify: `backend/schemas/order.schema.js`, `backend/controllers/order.controller.js`
- Create: `backend/test/order.test.js`

**Interfaces:**
- Consumes: `decorateProduct` / `finalPrice` (Task 1), model (Task 2).
- Produces: item checkout menerima `variantId?: string`. `OrderItem.price` = harga satuan akhir (setelah diskon), `OrderItem.variantId` dan `OrderItem.variant` (nama) tersimpan. `updateOrderStatus` mengagregasi per `(productId, variantId)` dan mengurangi atau mengembalikan `ProductVariant.stock` untuk item bervarian, `Product.stock` untuk lainnya. Klaim atomik `stockDeducted` dan pola `updateMany ... stock >= qty` tidak berubah. Spec menyebut "lewati bila varian sudah dihapus": tidak perlu diimplementasikan karena varian yang pernah dipesan tidak bisa dihapus (Task 3).

- [ ] **Step 1: Tulis test gagal** di `order.test.js`. Ongkir Binderbyte di-mock: ganti `global.fetch` selama test dengan fungsi yang mengembalikan `{ code: '200', data: { results: [{ costs: [{ service: 'REG', price: 10000 }] }] } }` untuk URL berawalan `https://api.binderbyte.com`, dan meneruskan sisanya ke `fetch` asli. Set `BINDERBYTE_API_KEY` dan `BINDERBYTE_ORIGIN_ID` palsu. Kasus:
  - Produk bervarian, diskon 50, varian harga `null` dan produk `price: 230000`: order 2 unit → `OrderItem.price` 115000, `totalPrice` 230000 + 10000, `variantId` dan nama varian tersimpan.
  - Order tanpa `variantId` untuk produk bervarian → 400. `variantId` milik produk lain → 400. Stok varian 1, minta 2 → 400. Dua baris dengan varian sama, jumlah 1 + 2, stok 2 → 400.
  - Produk tanpa varian: harga, stok, dan alur sama seperti sebelumnya (harga setelah diskon bila ada diskon).
  - Ubah status `PAID` mengurangi stok varian (bukan `Product.stock`), `PAID` kedua kali tidak mengurangi lagi, `CANCELLED` mengembalikan stok varian, stok varian kurang saat `PAID` → 400 dan stok tidak berubah.
  - Mengubah diskon produk setelah order tidak mengubah `OrderItem.price` order lama.
  - Berat dipakai untuk ongkir: verifikasi parameter `weight` yang dikirim ke Binderbyte memakai `variant.weight` bila ada (tangkap body `URLSearchParams` pada mock).
- [ ] **Step 2: Jalankan** `npm test -- test/order.test.js`, harus gagal.
- [ ] **Step 3: Implementasi.** Ambil produk dengan `include: { variants: true }`. Untuk produk bervarian, `variantId` wajib dan harus milik produk. Cek stok terhadap total kuantitas per `(product, varian)`, bukan per baris. Abaikan `variantId` bila produk tidak punya varian (nama varian lama tetap dari `item.variant || product.variant || 'Standard'`).
- [ ] **Step 4: Jalankan** seluruh `npm test`, harus lulus.
- [ ] **Step 5: Commit** `feat(api): variant and discount aware orders and stock`

## Task 5: Pengaturan situs (WhatsApp)

**Files:**
- Create: `backend/schemas/settings.schema.js`, `backend/controllers/settings.controller.js`, `backend/routes/settings.routes.js`, `backend/test/settings.test.js`
- Modify: `backend/app.js` (pasang `app.use('/api', settingsRoutes)`)

**Interfaces:**
- Consumes: `normalizeWhatsApp` dari `utils/phone.util.js`, `verifyAdmin`.
- Produces: `GET /api/settings` → `{ whatsappNumber: string, whatsappMessage: string, whatsappEnabled: boolean }` (hanya tiga field itu, publik). `PUT /api/settings` (admin) dengan body yang sama, mengembalikan data tersimpan. `updateSettingsSchema` memvalidasi: nomor (setelah `normalizeWhatsApp`) cocok `/^62\d{8,13}$/`, pesan 1 sampai 300 karakter setelah trim, `whatsappEnabled` boolean. Baris pengaturan dibuat dengan upsert (`id: 1`) bila belum ada.

- [ ] **Step 1: Tulis test gagal:** `GET` publik mengembalikan nilai bawaan (nomor `6281225530033`, pesan `Halo Mendadak Outdoor, saya mau tanya.`, `true`) dan persis tiga key. `PUT` tanpa token → 401. `PUT` dengan `0812-2553-0033` tersimpan sebagai `6281225530033`. `PUT` dengan `abc` → 400. `PUT` pesan kosong → 400. Setelah `PUT whatsappEnabled=false`, `GET` mencerminkannya.
- [ ] **Step 2: Jalankan** test, harus gagal.
- [ ] **Step 3: Implementasi** schema, controller, dan routes.
- [ ] **Step 4: Jalankan** seluruh `npm test`, harus lulus.
- [ ] **Step 5: Commit** `feat(api): site settings for whatsapp button`

## Task 6: Dasar frontend (tipe, format, pengaturan situs, tombol WhatsApp)

**Files:**
- Modify: `frontend/src/types/index.ts`, `frontend/src/app/layout.tsx`
- Create: `frontend/src/lib/format.ts`, `frontend/src/lib/whatsapp.ts`, `frontend/src/context/SiteSettingsContext.tsx`, `frontend/src/components/WhatsAppButton.tsx`, `frontend/src/components/PriceDisplay.tsx`

**Interfaces:**
- Produces:
  - `types/index.ts`: `ProductVariant = { id: string; name: string; price?: number | null; weight?: number | null; stock: number; unitPrice: number; finalPrice: number; unitWeight: number }`; `Product` ditambah `discountPercent?: number | null; finalPrice?: number; minFinalPrice?: number; maxFinalPrice?: number; totalStock?: number; hasVariants?: boolean; variants?: ProductVariant[]`; `SiteSettings = { whatsappNumber: string; whatsappMessage: string; whatsappEnabled: boolean }`.
  - `formatRupiah(n: number): string` mengembalikan `Rp ` + `n.toLocaleString('id-ID')`.
  - `buildWhatsAppUrl(number: string, message: string, productName?: string): string` menghasilkan `https://wa.me/<number>?text=<encoded>`, dengan ` tentang <productName>` ditambahkan sebelum titik akhir pesan bila nama produk diberikan (hapus titik akhir pesan lalu tambahkan `.`).
  - `SiteSettingsProvider` dan `useSiteSettings(): { settings: SiteSettings | null; loading: boolean }`, mengambil `GET ${API_URL}/api/settings` sekali. Gagal → `settings: null`.
  - `<WhatsAppButton productName?: string />` tombol hijau tetap di kanan bawah, mengikuti safe-area, `aria-label="Tanya lewat WhatsApp"`, tidak dirender bila `settings` null, `whatsappEnabled` false, atau path diawali `/admin`. Di halaman produk menerima nama produk lewat konteks ringan (prop pada halaman itu, lihat Task 9).
  - `<PriceDisplay finalPrice: number, originalPrice?: number, discountPercent?: number, size?: 'sm' | 'lg' />` menampilkan harga akhir, harga asli dicoret dan badge `-N%` (dibulatkan) bila `originalPrice > finalPrice`.

- [ ] **Step 1:** Tulis ketiga berkas pustaka dan konteks, lalu komponen. Pasang `SiteSettingsProvider` dan `WhatsAppButton` di `layout.tsx` di dalam provider yang sudah ada.
- [ ] **Step 2: Verifikasi:** `npm run lint` dan `npm run build` di `frontend/` (set `NEXT_PUBLIC_API_URL=http://localhost:5000`). Catat dulu hasil lint pada `main` sebagai baseline di ledger: kegagalan lama bukan tanggung jawab rencana ini, tetapi tidak boleh bertambah.
- [ ] **Step 3: Cek manual di browser** (backend berjalan dengan database pengembangan, izin pengguna diminta lebih dulu): tombol muncul di `/` dan `/cart`, tidak muncul di `/admin`, klik membuka `wa.me` dengan pesan bawaan, dan hilang bila backend dimatikan.
- [ ] **Step 4: Commit** `feat(web): site settings context, whatsapp floating button, price display`

## Task 7: Lightbox zoom foto

**Files:**
- Create: `frontend/src/components/Lightbox.tsx`
- Modify: `frontend/src/app/product/[id]/page.tsx` (hanya area foto utama)

**Interfaces:**
- Produces: `<Lightbox images: string[], index: number, alt: string, onClose: () => void, onIndexChange: (i: number) => void />`. Layar penuh, tombol tutup, Esc menutup, panah kiri/kanan dan geser sentuh berpindah foto, klik foto memperbesar 2x (klik lagi mengecil), fokus terkunci di dalam lightbox dan kembali ke pemicu saat ditutup, `role="dialog"`, `aria-modal`, dan `aria-label`.

- [ ] **Step 1:** Implementasi `Lightbox.tsx` tanpa dependensi baru.
- [ ] **Step 2:** Di halaman produk, jadikan foto utama dapat diklik (kursor zoom, `aria-label="Perbesar foto"`) dan buka `Lightbox` dengan `galleryImages` dan `activeImageIndex`.
- [ ] **Step 3: Verifikasi:** lint dan build lulus. Cek manual desktop dan lebar HP: buka, geser, Esc, zoom 2x, fokus kembali.
- [ ] **Step 4: Commit** `feat(web): photo lightbox with zoom on product page`

## Task 8: Admin: pengaturan, diskon, varian, batas foto 20

**Files:**
- Create: `frontend/src/components/admin/AdminSettings.tsx`, `frontend/src/components/admin/VariantEditor.tsx`, `frontend/src/lib/discount.ts`
- Modify: `frontend/src/types/admin.ts` (`AdminTab` ditambah `'settings'`, `ProductItem` ditambah `discountPercent?: number | null`, `variants?` seperti `ProductVariant`), `frontend/src/components/admin/AdminHeader.tsx` (tab "Pengaturan"), `frontend/src/components/admin/AdminProducts.tsx`, `frontend/src/app/admin/page.tsx`

**Interfaces:**
- Produces:
  - `lib/discount.ts`: `percentFromFinalPrice(base: number, finalPrice: number): number` (presisi penuh, hasil dijepit ke `0..99.9999`), `finalFromPercent(base: number, percent: number): number` (rumus sama dengan backend, `Math.round`).
  - `VariantDraft = { id?: string; name: string; price: string; weight: string; stock: string }` dan `<VariantEditor variants: VariantDraft[], onChange: (v: VariantDraft[]) => void />` (tambah/hapus baris, kolom harga dan berat berlabel "kosong = ikut produk").
  - `<AdminSettings getAuthHeaders />` memuat `GET /api/settings`, menyimpan lewat `PUT`, menampilkan toast hasil, dengan nomor, pesan, dan saklar tampil.
  - `MAX_PRODUCT_IMAGES = 20` dipakai di `admin/page.tsx` dan `AdminProducts.tsx` (satu konstanta, diekspor dari satu tempat).

- [ ] **Step 1:** Tulis `lib/discount.ts`. Verifikasi dengan skrip sekali pakai di terminal: `percentFromFinalPrice(21309000, 9000000)` lalu `finalFromPercent(21309000, hasil)` sama `9000000`.
- [ ] **Step 2:** Form produk: tambahkan kolom "Diskon (%)" dan "Harga setelah diskon" yang saling menghitung saat salah satu diisi (berdasarkan kolom harga), `VariantEditor`, dan kirim `variants` (JSON string, selalu dikirim) dan `discountPercent` (string, kosong bila tidak ada) di `FormData`. Bila ada varian, kolom stok produk dinonaktifkan dan menampilkan jumlah stok varian, dan `stock` yang dikirim `"0"`. `handleEditProduct` memuat diskon dan varian ke form. Pesan galat 409 dari server ditampilkan lewat toast yang sudah ada.
- [ ] **Step 3:** Daftar produk di admin menampilkan jumlah varian dan total stok (`totalStock`), serta label diskon.
- [ ] **Step 4:** Tab "Pengaturan": tambah ke `AdminHeader` dan render `AdminSettings` di `admin/page.tsx`.
- [ ] **Step 5: Verifikasi:** lint dan build lulus. Cek manual: buat produk bervarian dan berdiskon, edit, hapus varian yang belum dipesan, unggah lebih dari 5 foto (sampai 20), ubah nomor WhatsApp lalu cek tombol di toko berubah.
- [ ] **Step 6: Commit** `feat(admin): discount, variants, settings tab and 20-photo limit`

## Task 9: Halaman produk, keranjang, dan checkout

**Files:**
- Modify: `frontend/src/app/product/[id]/page.tsx`, `frontend/src/context/CartContext.tsx`, `frontend/src/app/cart/page.tsx`, `frontend/src/app/checkout/page.tsx`, `frontend/src/app/wishlist/page.tsx`

**Interfaces:**
- Consumes: `PriceDisplay`, `useSiteSettings`, `buildWhatsAppUrl`, `Lightbox` (Task 6, 7), `Product`/`ProductVariant` (Task 6).
- Produces:
  - `CartItem` ditambah `variantId?: string`. `getCartKey(item: Pick<CartItem, 'id' | 'variant' | 'variantId'>): string` mengembalikan `` `${id}:${variantId ?? variant}` ``. `removeFromCart(key: string)` dan `updateQuantity(key: string, quantity: number)` memakai kunci itu. `addToCart` dan `buyNow` menerima `variantId` lewat `CartProductInput`.

- [ ] **Step 1:** `CartContext`: terapkan kunci baru di `addToCart`, `buyNow`, `removeFromCart`, `updateQuantity`. Perbarui pemanggil di `cart/page.tsx` (kunci React, tombol jumlah, hapus).
- [ ] **Step 2:** Halaman produk: buang normalisasi `variants: string[]` lama. Bila `hasVariants`: tombol pilihan varian (varian stok 0 dicoret dan nonaktif, varian pertama yang tersedia terpilih otomatis), harga, stok, dan batas jumlah mengikuti varian terpilih, `addToCart` mengirim `variantId`, nama, harga akhir, dan `unitWeight`. Bila semua varian habis tampilkan "Habis". `PriceDisplay` menampilkan harga akhir dengan harga asli dicoret. Pasang `<WhatsAppButton productName={product.name} />` di halaman ini dan pastikan tombol global tidak muncul dobel (tombol global menyembunyikan diri di `/product/*`, atau halaman ini yang menggantikan; pilih satu cara dan terapkan).
- [ ] **Step 3:** Checkout: kirim `variantId` pada tiap item, ganti `adminPhone` tetap dengan `settings?.whatsappNumber ?? '6281225530033'` dan bangun tautan dengan `buildWhatsAppUrl`. Pastikan kesalahan 400 dari server (misalnya "Pilih varian...") tampil ke pembeli lewat mekanisme galat yang sudah ada di berkas ini.
- [ ] **Step 4:** Wishlist: tampilkan `finalPrice ?? price`.
- [ ] **Step 5: Verifikasi:** lint dan build lulus. Cek manual alur penuh: pilih varian, masuk keranjang (dua varian beda dari produk sama jadi dua baris), checkout sampai kode pesanan terbit, ubah status di admin menjadi `PAID` lalu cek stok varian berkurang.
- [ ] **Step 6: Commit** `feat(web): variant selection, discounted prices and settings-driven checkout`

## Task 10: Katalog dan kartu produk

**Files:**
- Modify: `frontend/src/components/ProductGrid.tsx`, `frontend/src/components/CatalogContainer.tsx`

**Interfaces:**
- Consumes: `PriceDisplay`, `formatRupiah`, `Product` (Task 6).

- [ ] **Step 1:** `ProductGrid`: tampilkan badge diskon dan harga akhir. Bila `maxFinalPrice !== minFinalPrice`, tampilkan rentang `formatRupiah(min) – formatRupiah(max)`. Untuk produk `hasVariants`, ganti tombol keranjang dan beli langsung dengan satu tombol "Pilih Varian" yang membuka `/product/<id>`. Produk dengan `totalStock === 0` tampil "Habis" dan tombolnya nonaktif. Produk tanpa varian: perilaku tombol tidak berubah, harga yang dimasukkan ke keranjang adalah `finalPrice`.
- [ ] **Step 2:** `CatalogContainer`: filter rentang harga dan pengurutan memakai `minFinalPrice ?? price`. Perluas tipe `CatalogProduct` lokal dengan field baru.
- [ ] **Step 3: Verifikasi:** lint dan build lulus. Cek manual: filter "di bawah Rp 100.000" dan urutan termurah memperlakukan produk berdiskon dengan benar, kartu produk bervarian menampilkan rentang harga dan "Pilih Varian".
- [ ] **Step 4: Commit** `feat(web): discount badge, price range and variant-aware catalog`

## Task 11: Seed, README, dan penutup

**Files:**
- Modify: `backend/prisma/seed.js`, `README.md`

- [ ] **Step 1:** Seed: tambahkan satu produk contoh bervarian dan berdiskon (upsert menurut nama agar bisa dijalankan berulang) dan pastikan baris `SiteSetting` ada. Jalankan `npm run seed` dua kali di database pengembangan, tidak boleh membuat duplikat.
- [ ] **Step 2:** README: tambahkan `GET /api/settings`, `PUT /api/settings`, field `variants` dan `discountPercent` pada endpoint produk, batas foto 20, dan catatan: **saat setup VPS, atur `client_max_body_size 120m` di Nginx** (menggantikan 25m).
- [ ] **Step 3: Verifikasi akhir:** `npm test` di `backend/` lulus, `npm run build` di `frontend/` lulus, pencarian kata terlarang sesuai aturan proyek tidak menemukan apa pun di repo, `git log` tidak mengandung atribusi Claude/Anthropic.
- [ ] **Step 4: Commit** `chore: seed sample variant product and document new endpoints`
- [ ] **Step 5:** Laporkan ke pengguna ringkasan perubahan dan daftar commit di `feat/revisi-toko`. Pengguna yang melakukan push dan membuka PR untuk review. Tidak ada merge ke `main`.
