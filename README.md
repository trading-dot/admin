# admin.gloriam.id

Admin gabungan FVCKTHERULES: **satu login**, satu menu yang dikelompokkan per pekerjaan. Di laptop menu tetap di kiri; di HP ada bilah cepat di bawah (Beranda, Order, Kirim, Kas, Menu).

| Kelompok | Isi (panel/tab di alamat `#panel/tab`) |
|---|---|
| Jualan | Beranda (`insight/utama`), Order, Pengiriman (`web/kirim`), Rekap Pesanan, Kabar Pre Order (`web/lacak`), Pelanggan |
| Toko | Produk, Aksesoris, Stok, Tabel Ukuran (`web/ukuran`), Voucher, Urutan Produk (`web/tata`), Tema Web (`web/tema`), Banner, Galeri Toko |
| Bio Instagram | Halaman Link (`web/link`), isi gloriam.id/lineup |
| Keuangan | Ringkasan Kas (`keuangan/dash`), Pemasukan, Pengeluaran, Laba Kaos, Ongkir |
| Laporan | Laporan Lengkap (`insight/ringkasan`), Pengunjung, Aktivitas Pengunjung, Tanya AI, Pemakaian Kuota (`pemakaian/kuota`) |
| Jurnal | Ringkasan Jurnal, Cek Tulisan AI, Artikel, Diskusi, Atur Jurnal |
| Kota & Game | Progres di Kota, Sorotan Kota, Foto Kota, Dinding dan Stiker Kota/Game, Musik Game, Pengaturan Dinding |
| Kantor AI | tautan ke https://ai.fucktherules.my.id |

Menambah atau mengganti nama menu: ubah `MENU` di `shell.js` (`[panel, tab, nama, ikon, kata bantu pencarian]`). Tombol cepat HP: `CEPAT`.

## Aturan tampilan
- Judul halaman hanya di bilah atas shell; panel tidak menampilkan judulnya lagi saat dibuka lewat shell.
- Huruf tulisan tangan (Gaegu) hanya untuk judul dan angka besar, sisanya Inter. Tulis kalimat biasa, bukan HURUF BESAR.
- Tombol berbahaya atau jarang dipakai masuk ke menu "..." (`details.mn`), dan setiap hapus harus bertanya dulu.
- Alamat bagian ketiga membuka saringan: `#web/order/dp`, `#web/order/pending`.
- Lencana angka di menu dikirim panel lewat `postMessage({ fvck: "angka", isi: { "web/order": 2 } })`.
- Beranda, Order, dan Pengiriman mendengarkan database (`onSnapshot`), jadi berubah sendiri. Daftar order menunggu dulu selama ada isian yang belum disimpan (`sedangMengisi` di `web-admin.js`).
- Rumus "perlu dikirim" (lunas, belum ada resi, belum ditandai dikirim) ada di 3 file dan harus sama: `web-admin.js`, `web-admin-kirim.js`, `insight-calc.js`.
- Kalau CSS/JS berubah, naikkan `?v=` di html yang memuatnya. `web-admin-kirim.js` diimpor dari dua file, versinya harus sama.

## Panduan desain (folder `panduan/`)
Kanvas dan patokan yang diunduh dari form Produk dan Aksesoris, di bawah kolom "Gambar desain untuk game 3D". Ukurannya mengikuti kode game (`game.js`: `PRINT_W`, `PRINT_MAXH`, `PRINT_TOP`, dan `syncAcc`).

| Berkas | Ukuran | Dipakai untuk |
|---|---|---|
| `kanvas-kaos-1200x1714.png` | 28 × 40 cm | desain dada kaos, PNG transparan |
| `kanvas-aksesoris-kecil-1200x1200.png` | 30 × 30 cm | aksesoris di atas meja, latar terisi penuh |
| `kanvas-aksesoris-besar-1200x1684.png` | 68 × 95 cm | aksesoris BESAR di tembok, PNG transparan |
| `kanvas-banner-1600x860.png` | 1600 × 860 px | banner beranda kedua toko, dengan garis area aman (form Banner) |
| `patokan-kaos.png`, `patokan-aksesoris.png` | gambar penjelasan | letak dan cara pakai |

Membuat ulang semuanya: `node panduan/buat.mjs` (butuh Playwright dan font Inter).

## Cara kerja
- `index.html` + `auth.js` = login sekali. Login masuk ke 4 koneksi Firebase sekaligus (toko x2, jurnal, keuangan) dengan email & password yang sama.
- Semua file ada di root (kecuali gambar di `tema/` dan `panduan/`). Tiap panel dimuat di iframe (`web.html`, `jurnal.html`, `keuangan.html`) dan memakai sesi yang sama (satu origin). Selain tampilan, perubahan di panel jurnal dan keuangan hanya:
  - `jurnal-firebase.js` dan `keuangan-app.js`: app Firebase diberi nama (`jurnalAdmin`, `keuanganAdmin`) supaya sesi dari shell terbaca.
  - tiap `index.html` panel: tambah `*-embed.css` (tema + sembunyikan navigasi bawaan) dan `bridge.js`.
- Panel yang dibuka langsung (mis. `/keuangan.html`) otomatis dialihkan ke shell.

## Pasang di GitHub Pages
1. Buat repo baru, upload isi folder ini, Settings -> Pages -> branch `main` / root.
2. Custom domain `admin.gloriam.id` (file `CNAME` sudah ada) dan buat record DNS CNAME `admin` -> `<username>.github.io`.
3. Firebase Console -> Authentication -> Settings -> **Authorized domains**: tambah `admin.gloriam.id` di 3 project (`fvcktherules-store`, `fvck-journal`, `keuangan-fvck`). Wajib untuk tombol Google.
4. Kalau API key dibatasi per referrer di Google Cloud, tambahkan `https://admin.gloriam.id/*`.
