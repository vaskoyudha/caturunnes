# Checkmate Arena 2026 — CATUR UNNES

Landing page dan sistem informasi manajemen pendaftaran peserta **Kejuaraan Catur UNNES 2026** (Open Putra, Open Putri, U-16, U-12) yang diselenggarakan UKM Catur Universitas Negeri Semarang.

Aplikasi mencakup alur pendaftaran peserta, verifikasi berkas oleh Kestari dan Bendahara, dashboard Ketua Pelaksana, leaderboard, serta ekspor CSV untuk Swiss-Manager.

## Teknologi

a. React 19 + TypeScript + Vite 8
b. Tailwind CSS v4
c. Express 4 sebagai API dan server produksi
d. Penyimpanan JSON di disk (`.simpel_data/`) dan berkas privat di `.simpel_private_uploads/`

## Fitur

a. Landing page turnamen: kategori, timeline, countdown, guidebook, dan leaderboard publik
b. Registrasi bertahap (wizard) dengan unggah berkas persyaratan
c. Portal peserta: status verifikasi, riwayat pembayaran, dan revisi berkas
d. Portal panitia: verifikasi Kestari/Bendahara, dashboard Ketua Pelaksana, manajemen pemenang, dan ekspor CSV
e. Akun peserta simulasi untuk mencoba alur pendaftaran tanpa data asli
f. Sesi login berbasis Bearer token dengan masa berlaku 12 jam

## Menjalankan secara lokal

Prasyarat: Node.js 20 atau lebih baru.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Server berjalan di <http://localhost:3000>. Gunakan `localhost`, bukan `127.0.0.1`, agar aset Vite termuat dengan benar.

## Variabel lingkungan

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `COMMITTEE_PASSCODE` | Tidak | Passcode akun panitia bawaan (Admin, Kestari, Bendahara, Ketua, Tim). Bila kosong, akun panitia dibuat lewat formulir setup satu kali di aplikasi. Minimal 8 karakter. |
| `DEMO_PARTICIPANT_PASSCODE` | Tidak | Passcode akun peserta simulasi (`peserta@catur.unnes.ac.id`). Bila kosong, aktifkan lewat formulir setup satu kali di aplikasi. Minimal 8 karakter. |
| `PREVIEW_AUTOFILL_COMMITTEE` | Tidak | Set `true` untuk ikut mengirim sandi panitia ke halaman login agar chip Admin/Panitia terisi otomatis. **Peringatan:** siapa pun yang membuka situs dapat membaca sandi ini. Biarkan kosong untuk produksi. |
| `PORT` | Tidak | Port HTTP server. Default `3000`. |
| `GEMINI_API_KEY` | Tidak | Hanya dipakai bila fitur AI Studio diaktifkan. |
| `APP_URL` | Tidak | URL publik aplikasi untuk tautan mandiri. |

Jangan pernah melakukan commit pada berkas `.env`, `.env.local`, maupun isi `.simpel_data/`.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server Express + Vite (mode pengembangan) |
| `npm run build` | Membangun bundel produksi ke `dist/` |
| `npm start` | Menjalankan server produksi dari `dist/` |
| `npm run lint` | Pemeriksaan tipe TypeScript (`tsc --noEmit`) |

## Struktur

```
server.ts              API Express, sesi, dan penyajian aset
server/store.ts        Penyimpanan data, otorisasi, dan aturan domain
src/App.tsx            Komposisi halaman dan rute
src/components/        Komponen landing page dan portal
src/data/              Data statis turnamen
src/lib/api.ts         Klien API
src/types/simpel.ts    Tipe domain bersama klien dan server
```

## Lisensi

Proyek internal UKM Catur UNNES. Seluruh hak cipta dilindungi.
