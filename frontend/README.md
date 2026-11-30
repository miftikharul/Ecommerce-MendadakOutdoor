# Frontend Mendadak Outdoor

Frontend menggunakan Next.js App Router, React, TypeScript, dan Tailwind CSS.

## Menjalankan secara lokal

1. Pastikan backend sudah berjalan pada `http://localhost:5000`.
2. Buat file `.env.local` di folder `frontend`:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000
   ```

3. Install dependency dan jalankan:

   ```powershell
   npm ci
   npm run dev
   ```

4. Buka `http://localhost:3000`.

## Pemeriksaan production

```powershell
npm ci
npm run build
npm start
```

Untuk deployment, ubah `NEXT_PUBLIC_API_URL` menjadi URL backend production. Origin frontend juga harus ditambahkan ke `ALLOWED_ORIGINS` pada konfigurasi backend.
