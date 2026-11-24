# PRONUTS CRM

Prototipe dashboard CRM untuk PRONUTS, usaha donat kacang bambara. Dibuat untuk
tugas mata kuliah Customer Relationship Management, semester 5.

**Alamat produksi:** https://prontus-crm.vercel.app
**Repo:** https://github.com/rzayyanr/pronuts-crm (privat)

## Masuk

| | |
|---|---|
| Email | `cs@pronuts.id` atau `zayyan@pronuts.id` |
| Kata sandi | `pronuts123` |

Kata sandi ini tertulis di kode dan memang kata sandi demo, bukan autentikasi
sungguhan.

## Yang sudah berfungsi

- **Kotak Masuk**: percakapan dari enam kanal, filter kanal dan "belum dibalas",
  pencarian, gelembung pesan masuk dan keluar, catat balasan, tandai belum
  dibaca, dan ubah percakapan menjadi tiket. Balasan dicatat sebagai riwayat,
  bukan dikirim otomatis.
- **Ringkasan**: enam kartu metrik, grafik pesanan 7 hari, kanal asal pelanggan,
  pelanggan berulang, penanda baris pelanggan mungkin ganda.
- **Pesanan**: daftar dari enam kanal, filter status, pencarian, ubah status.
- **Tiket Keluhan**: antrean dengan target tanggap per urgensi, filter, detail
  tiket, riwayat kejadian, catatan internal, ambil tiket, tandai selesai.
- **Pelanggan**: deteksi kemungkinan ganda dari nomor telepon yang dinormalkan,
  penggabungan dengan pratinjau, dan pembatalan yang mengembalikan data persis.
- **Profil pelanggan**: total belanja, riwayat pesanan, tiket, feedback.
- **Broadcast**: enam segmen dihitung dari data (berulang, baru, belum pesan,
  tidak aktif 30 hari, pernah komplain), template pesan dengan
  `{nama}`/`{varian}`/`{pesanan}`, pratinjau, dan unduh CSV berisi pesan siap
  kirim. Tidak ada pengiriman otomatis karena kanal belum terhubung.
- **Pengaturan**: kembalikan data contoh dengan konfirmasi, unduh dan pulihkan
  cadangan JSON (berkas rusak ditolak tanpa merusak data), kelola akun staf,
  dan pilih tema yang tersinkron dengan sidebar.
- **Dua mode warna**: Abu wireframe dan Warna PRONUTS, mengikuti dua kolom di
  berkas Figma.

Semua layar utama pada rancangan Figma sudah tersedia. Fitur kecil yang belum
dibuat: form tiket manual, tambah pesanan manual, dan ekspor tabel.

## Menjalankan

```bash
npm install
npm run dev
```

```bash
npm run lint     # oxlint
npm test         # vitest, 110 tes
npm run build    # build produksi
```

## Data

Semua data disimpan di `localStorage` peramban, bukan di server:

| Kunci | Isi |
|---|---|
| `prontus.crm.state.v1` | pelanggan, pesanan, tiket, feedback, catatan penggabungan |
| `prontus.crm.session.v1` | sesi staf yang sedang masuk |
| `prontus.crm.theme` | mode warna |

Artinya setiap pengunjung melihat data contohnya sendiri, dan perubahan yang
dilakukan satu orang tidak terlihat oleh orang lain. Kalau versi data contoh
dinaikkan (`seedState.version`), data lama otomatis diganti data baru.

Data contoh memuat 12 pelanggan dengan dua kelompok ganda yang disengaja supaya
penggabungan bisa didemokan.

## Deploy

```bash
git push
```

Proyek ini sudah tersambung ke GitHub, jadi setiap push ke `main` otomatis
di-deploy oleh Vercel sekitar satu menit kemudian. Tidak perlu menjalankan
perintah Vercel lagi.

Kalau perlu deploy paksa tanpa commit baru:

```bash
vercel deploy --prod --yes --project prontus-crm
```

`vercel.json` memuat aturan supaya rute seperti `/pelanggan/c-1` tetap membuka
aplikasi walaupun diakses langsung, bukan 404.

## Struktur

```
src/
  domain/      tipe, logika murni (tiket, pelanggan), dan tesnya
  data/        seed, repository (satu pintu akses data), hook useCrm
  pages/       Ringkasan, Pesanan, Tiket, DetailTiket, Pelanggan,
               GabungPelanggan, ProfilPelanggan, Login, BelumDikerjakan
  components/  Shell, Badges, ThemeSwitch
  lib/         format angka dan tanggal, tema warna
```

Logika yang perlu diuji dipisah ke `domain/` supaya bisa dites tanpa peramban.
Komponen tidak pernah menyentuh `localStorage` langsung, semuanya lewat
`data/repository.ts`, sehingga penggantian ke Supabase nanti cukup mengganti satu
berkas itu.
