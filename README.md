# Summit Gym Backend

REST API backend untuk aplikasi **Summit Gym**, dibangun menggunakan **Express.js** dan **Supabase**.

## Tech Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js 5
- **Database & Auth**: Supabase (`@supabase/supabase-js`)
- **Validasi**: Joi
- **Dokumentasi API**: OpenAPI 3.0 (`swagger-jsdoc` + `swagger-ui-express`)
- **API Testing**: Bruno

---

## Prasyarat

Pastikan sudah terpasang di perangkat kamu:
- [Node.js](https://nodejs.org/) (disarankan versi 18 LTS atau lebih baru)
- `npm` (sudah termasuk saat install Node.js)
- Akun & project [Supabase](https://supabase.com/) (atau minta credential `.env` ke tim backend)

---

## Cara Menjalankan Server (Lokal)

### 1. Clone Repository

```bash
git clone https://github.com/Asah-A26-CS109/summit-gym-backend.git
cd summit-gym-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Jalankan Server

Untuk mode **development** (auto-restart saat ada perubahan kode menggunakan `nodemon`):

```bash
npm run dev
```

Atau jalankan langsung tanpa `nodemon`:

```bash
node src/server.js
```

Jika berhasil, terminal akan menampilkan:

```text
Server running at http://localhost:3000
```

- **Base URL API**: `http://localhost:3000/api/v1`

---

## Dokumentasi API (Swagger / OpenAPI)

Dokumentasi interaktif Swagger UI tersedia otomatis saat server berjalan. Tim **Frontend** dapat melihat daftar endpoint, struktur request/response, sekaligus mencobanya langsung dari browser.

- **URL Swagger UI**: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

![Dokumentasi API Swagger](./docs/swagger-ui.png)

### Cara Mencoba Endpoint di Swagger UI (untuk Frontend)

1. Pastikan server backend sudah berjalan (`npm run dev`).
2. Buka [http://localhost:3000/api-docs](http://localhost:3000/api-docs) di browser.
3. Untuk endpoint yang membutuhkan autentikasi (bertanda ikon gembok):
   - Jalankan endpoint **`POST /login`** terlebih dahulu melalui tombol **Try it out → Execute** untuk mendapatkan `accessToken`.
   - Klik tombol **Authorize** di kanan atas halaman Swagger UI.
   - Paste **`accessToken`** saja (tanpa mengetik kata `Bearer `), lalu klik **Authorize → Close**.
   - Sekarang semua endpoint terproteksi dapat langsung dicoba melalui **Try it out → Execute**.

---

## API Testing (Bruno)

Koleksi API test tersedia di folder `bruno/`:

1. Buka aplikasi [Bruno](https://www.usebruno.com/) → **Open Collection** → pilih folder `bruno/`.
2. Pilih environment **`local`** di kanan atas, lalu sesuaikan `email` dan `password` akun test pada `bruno/environments/local.bru`.
3. Jalankan folder test untuk memverifikasi endpoint.
