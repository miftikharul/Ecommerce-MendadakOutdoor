# Mendadak Outdoor E-Commerce

Aplikasi e-commerce perlengkapan outdoor dengan frontend Next.js, backend Express.js, Prisma ORM, dan PostgreSQL.

## Persyaratan

- Node.js 20.9 atau lebih baru (disarankan Node.js 22 LTS)
- npm
- PostgreSQL yang dapat diakses dari backend
- API key Binderbyte dan origin ID untuk pencarian lokasi, ongkir, dan pelacakan resi

## 1. Konfigurasi backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` dan isi nilai yang benar:

```env
PORT=5000
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
JWT_SECRET="isi-dengan-random-secret-yang-panjang"
BINDERBYTE_API_KEY="API_KEY_BINDERBYTE"
BINDERBYTE_ORIGIN_ID="ORIGIN_ID_BINDERBYTE"
ADMIN_USERNAME="admin@example.com"
ADMIN_PASSWORD="ganti-password-admin-yang-kuat"
ALLOWED_ORIGINS="http://localhost:3000"
```

`ADMIN_USERNAME` dipakai sebagai **email login admin**. Jangan commit file `.env` dan jangan membagikan secret, password, atau API key.

Siapkan database PostgreSQL yang sesuai dengan `DATABASE_URL`, lalu jalankan:

```powershell
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Backend berjalan di `http://localhost:5000`. `npm run seed` membuat atau memperbarui akun admin serta data kategori dan brand awal.

## 2. Konfigurasi frontend

Buka terminal kedua dari root project:

```powershell
cd frontend
npm install
```

Buat `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Jalankan frontend:

```powershell
npm run dev
```

Frontend berjalan di `http://localhost:3000`.

## 3. Build production

Backend:

```powershell
cd backend
npm ci
npx prisma generate
npx prisma migrate deploy
npm start
```

Frontend:

```powershell
cd frontend
npm ci
npm run build
npm start
```

Atur `NEXT_PUBLIC_API_URL` ke URL backend production dan `ALLOWED_ORIGINS` ke origin frontend production. Pastikan direktori `backend/uploads` menggunakan persistent storage dan dapat disajikan melalui `/uploads`.

## 4. Catatan alur pesanan dan stok

- Checkout membuat pesanan berstatus `PENDING` dan mengembalikan `orderCode`.
- Stok dikurangi ketika admin mengubah status menjadi `PAID`.
- Stok dikembalikan ketika pesanan yang stoknya sudah dikurangi diubah menjadi `CANCELLED`.
- Endpoint daftar pesanan `GET /api/orders` dan perubahan status hanya untuk admin dengan `Authorization: Bearer <token>`.
- Tracking pesanan lokal menggunakan kode pesanan dan nomor WhatsApp. Format `08...` dan `+62...` dinormalisasi ke format yang sama.
- Upload foto produk menggunakan multipart field `images` (maksimal 5 foto per upload). File diproses menjadi WebP dan URL disimpan pada `Product.images`.

## 5. Endpoint utama

| Method | Endpoint | Akses |
|---|---|---|
| POST | `/api/auth/login` | Publik |
| GET | `/api/products` | Publik |
| GET | `/api/products/:id` | Publik |
| POST | `/api/orders` | Publik |
| GET | `/api/orders` | Admin |
| PUT | `/api/orders/:id/status` | Admin |
| GET | `/api/orders/track-local?query=...&phone=...` | Publik |
| POST | `/api/products` | Admin |
| PUT | `/api/products/:id` | Admin |

Untuk endpoint admin, sertakan header `Authorization: Bearer <token>` yang diperoleh dari endpoint login.
