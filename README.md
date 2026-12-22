# Dibayarin aset

Catatan keuangan pribadi yang menghitung tagihan mana yang sudah sanggup dibayar uang dari aset. Nama aplikasinya masih sementara.

## Isinya

- **Target tahunan.** Wajib ada minimal satu dan maksimal tiga per tahun. Targetnya boleh bukan uang, misalnya jumlah tagihan yang dibayarin aset.
- **Tagihan dibayarin aset.** Tagihan diurutkan dari yang paling kecil, lalu ditutup satu per satu pakai uang pasif.
- **Uji aset.** Tiap aset masuk salah satu dari empat kelompok: mesin uang, kerjaan terselubung, simpanan nilai, atau beban. Dasarnya uang bersih per bulan dan jam kerja pemiliknya.
- **Cek bulanan.** Diisi sekali sebulan, sekitar 10 menit. Catatan harian opsional.

## Cara buka

Semua kode ada di `index.html`, tanpa proses build.

| Cara | Data disimpan di |
| --- | --- |
| Buka `index.html` langsung di browser | Browser itu saja |
| Pasang sebagai artifact di claude.ai | Akun Claude orang yang membuka, jadi sama di HP dan laptop |

Sebagai artifact, halamannya perlu izin ini:

```json
{ "db": {}, "user": {}, "downloads": {}, "ui": { "claims": "all" } }
```

Kalau artifactnya dihapus, datanya ikut hilang. Unduh cadangan lewat tombol **Cadangan data**. File cadangan bisa dipulihkan di kedua cara di atas.

## Susunan kode

`index.html` berisi dua skrip:

- `<script id="mesin">` cuma hitungan, tanpa tampilan, jadi bisa dipakai ulang di aplikasi lain.
- Skrip di bawahnya mengurus tampilan dan penyimpanan.

Di akun, data dibagi jadi beberapa dokumen dalam koleksi `data/users/<id>`:

- `utama` berisi target, tagihan, aset, dan hasil cek bulanan.
- `catat-YYYY-MM` berisi catatan harian bulan itu.

Halaman hanya mengirim bagian yang berubah, supaya ubahan dari dua perangkat tergabung. Nilai `null` berarti sudah dihapus. Kiriman yang gagal disimpan dulu di browser, lalu dikirim ulang.

## Uji

```bash
npm install
npx playwright install chromium
npm test
npm run test:browser
```

`npm test` menguji hitungan. `npm run test:browser` menguji alur, ukuran layar, sentuhan di HP, dan penyimpanan akun dengan server tiruan.

Belum diuji di Safari dan Firefox.
