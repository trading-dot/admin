// Membuat ulang semua berkas panduan desain di folder ini: node panduan/buat.mjs
// Butuh Playwright (Chromium) dan font Inter terpasang. Angka di bawah mengikuti game (repo game, game.js):
//   kaos      : PRINT_W .28, PRINT_MAXH .40, PRINT_TOP -.15 (tepi atas desain 13 cm di bawah kerah)
//   aksesoris : syncAcc() -> kecil .30 x .30 m (selalu kotak), besar .72 x .94 m lebar dan WH .95 m tinggi
// Kalau angka di game berubah, ubah di sini, jalankan lagi, lalu ganti nama berkasnya di web.html.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright');
const DIR = fileURLToPath(new URL('.', import.meta.url));

const KAOS = { w: 1200, h: 1714, cm: 28, cmT: 40 };
const KECIL = { w: 1200, h: 1200, cm: 30, cmT: 30 };
const BESAR = { w: 1200, h: 1684, cm: 67.68, cmT: 95 };
const PINK = '#d6409f', INK = '#111', POP = '#e8551c';

const svg = (w, h, isi, latar = '') => `<!doctype html><meta charset="utf-8"><style>*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden}svg{display:block}text{font-family:Inter,sans-serif}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${latar ? `<rect width="${w}" height="${h}" fill="${latar}"/>` : ''}${isi}</svg>`;
const T = (x, y, t, s, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${o.b || 400}" fill="${o.c || INK}" text-anchor="${o.a || 'middle'}"${o.r ? ` transform="rotate(${o.r} ${x} ${y})"` : ''}${o.halo ? ` paint-order="stroke" stroke="${o.halo}" stroke-width="10" stroke-linejoin="round"` : ''}>${t}</text>`;
const L = (x1, y1, x2, y2, c, w, d = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
function ukur(x1, y1, x2, y2, c = POP) {                       // garis ukuran dengan panah di dua ujung
  const tegak = x1 === x2, k = 11, p = (x, y, s) => tegak ? `M${x - 7} ${y + s * k}L${x} ${y}L${x + 7} ${y + s * k}` : `M${x + s * k} ${y - 7}L${x} ${y}L${x + s * k} ${y + 7}`;
  return L(x1, y1, x2, y2, c, 3) + `<path d="${p(x1, y1, 1)}${p(x2, y2, -1)}" fill="none" stroke="${c}" stroke-width="3"/>`;
}
const daftar = (x, y, isi, s = 27, jarak = 46) => isi.map((t, i) => `<circle cx="${x + 6}" cy="${y + i * jarak - 9}" r="5" fill="${INK}"/>` + T(x + 28, y + i * jarak, t, s, { a: 'start', b: 500 })).join('');

// Kanvas: garis bantu di atas latar transparan, ukurannya persis ukuran gambar yang diunggah.
function kanvas({ w, h, cm, cmT }, { halus, tebal, ukuran, bawah }) {
  const k = w / cm; let s = '';
  for (let c = halus; c < cm - .01; c += halus) if (c % tebal) s += L(c * k, 0, c * k, h, PINK, 1.5).replace('/>', ' opacity=".28"/>');
  for (let c = halus; c < cmT - .01; c += halus) if (c % tebal) s += L(0, c * k, w, c * k, PINK, 1.5).replace('/>', ' opacity=".28"/>');
  for (let c = tebal; c < cm - .01; c += tebal) s += L(c * k, 0, c * k, h, PINK, 2.5).replace('/>', ' opacity=".6"/>');
  for (let c = tebal; c < cmT - .01; c += tebal) s += L(0, c * k, w, c * k, PINK, 2.5).replace('/>', ' opacity=".6"/>') + T(20, c * k - 9, c + ' cm', 24, { a: 'start', b: 700, c: PINK });
  s += L(w / 2, 0, w / 2, h, PINK, 3.5, '18 13');
  s += `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" fill="none" stroke="${PINK}" stroke-width="8" stroke-dasharray="30 17"/>`;
  s += T(w / 2, 66, 'SEMBUNYIKAN LAYER INI SAAT EKSPOR', 34, { b: 800, c: PINK, halo: '#fff' }) + T(w / 2, 112, ukuran, 28, { b: 500, c: PINK, halo: '#fff' });
  return svg(w, h, s + T(w / 2, h - 36, bawah, 27, { b: 500, c: PINK, halo: '#fff' }));
}

function patokanKaos() {
  const k = 9.4, cx = 600, y0 = 236, X = v => cx + v * k, Y = v => y0 + v * k;          // k = px per cm di gambar; kaos 50 x 70 cm
  const kaos = `M${X(-8.5)} ${Y(0)}L${X(-23)} ${Y(7.4)}L${X(-43)} ${Y(11.4)}L${X(-37)} ${Y(24.6)}L${X(-24.7)} ${Y(22.3)}L${X(-25)} ${Y(70)}L${X(25)} ${Y(70)}L${X(24.7)} ${Y(22.3)}L${X(37)} ${Y(24.6)}L${X(43)} ${Y(11.4)}L${X(23)} ${Y(7.4)}L${X(8.5)} ${Y(0)}`;
  let s = T(cx, 92, 'PATOKAN DESAIN KAOS', 46, { b: 800 }) + T(cx, 136, 'Posisi dan ukuran di game FVCKTHERULES, tampak depan', 26, { c: '#555' });
  s += `<path d="${kaos}Z" fill="#ecede8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${X(-8.5)} ${Y(0)}C${X(-7.5)} ${Y(5.4)} ${X(7.5)} ${Y(5.4)} ${X(8.5)} ${Y(0)}Z" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  s += `<rect x="${X(-14)}" y="${Y(13)}" width="${28 * k}" height="${40 * k}" fill="#f3dc92" stroke="${INK}" stroke-width="3.5" stroke-dasharray="13 9"/>`;
  s += L(cx, y0 - 30, cx, Y(73), '#999', 2, '10 8') + T(cx, y0 - 42, 'TENGAH', 19, { c: '#666', b: 600 });
  s += T(cx, Y(31), 'AREA DESAIN', 34, { b: 800, c: '#4a3a00', halo: '#f3dc92' }) + T(cx, Y(35), '28 × 40 cm', 27, { b: 600, c: '#4a3a00', halo: '#f3dc92' });
  s += L(X(-47), Y(0), X(-8.5), Y(0), '#aaa', 2, '7 7') + L(X(-47), Y(70), X(-25), Y(70), '#aaa', 2, '7 7');
  s += ukur(X(-19), Y(0), X(-19), Y(13)) + T(X(-20.2), Y(3.2), '13 cm', 25, { b: 700, c: POP, a: 'end', halo: '#fff' });
  s += ukur(X(-14), Y(11), X(14), Y(11)) + T(cx, Y(9.4), '28 cm', 25, { b: 700, c: POP, halo: '#ecede8' });
  s += ukur(X(16.6), Y(13), X(16.6), Y(53)) + T(X(19.8), Y(33), '40 cm', 25, { b: 700, c: POP, halo: '#ecede8', r: -90 });
  s += ukur(X(-47), Y(0), X(-47), Y(70), '#444') + T(X(-49), Y(35), 'panjang 70 cm', 24, { c: '#444', b: 600, r: -90 });
  s += ukur(X(-25), Y(62), X(25), Y(62), '#444') + T(cx, Y(66), 'lebar badan 50 cm', 24, { c: '#444', b: 600, halo: '#ecede8' });
  s += `<rect x="70" y="966" width="1060" height="668" rx="26" fill="#fffdf4" stroke="${INK}" stroke-width="4"/>` + T(110, 1030, 'Cara pakai', 34, { a: 'start', b: 800 });
  s += daftar(110, 1088, ['Buka kanvas kaos sebagai gambar baru, jangan ubah ukurannya.', 'Gambar di layer baru di atasnya. Bagian atas kanvas = dekat kerah.', 'Desain pendek? Taruh di atas, sisanya biarkan kosong.', 'Isi hanya desain cetaknya, tanpa gambar kaos, model, atau bayangan.', 'Warna kaos diambil dari kolom Warna di admin, bukan dari gambar.', 'Sembunyikan layer garis merah muda dan layer putih.', 'Simpan sebagai PNG transparan, di bawah 2 MB, lalu unggah di admin.'], 25, 50);
  s += T(110, 1482, '1200 px = 28 cm, jadi 1 cm = 43 px', 27, { a: 'start', b: 700, c: POP }) + T(110, 1530, 'Gambar ini hanya patokan, jangan ikut diekspor.', 25, { a: 'start', b: 500, c: POP });
  s += T(110, 1586, 'Ukuran ini untuk tampilan game. Untuk sablon, tanyakan ukuran berkas ke vendor.', 24, { a: 'start', c: '#555' });
  return svg(1200, 1714, s, '#fff');
}

function patokanAksesoris() {
  const k = 330, cx = 600, dasar = 1010, Y = m => dasar - m * k, X = m => cx + m * k;    // k = px per meter; tampak depan tembok meja AKSESORIS
  const kotak = (x, y, w, h, isi, o = '') => `<rect x="${X(x - w / 2)}" y="${Y(y + h / 2)}" width="${w * k}" height="${h * k}" fill="${isi}" ${o}/>`;
  let s = T(cx, 84, 'PATOKAN DESAIN AKSESORIS', 46, { b: 800 }) + T(cx, 128, 'Meja AKSESORIS di game FVCKTHERULES, tampak depan', 26, { c: '#555' });
  s += `<rect x="90" y="166" width="1020" height="${dasar - 166}" fill="#ecede8"/>` + L(90, dasar, 1110, dasar, INK, 4);
  s += kotak(0, 2.3, 1.4, .306, INK) + T(cx, Y(2.3) + 17, 'AKSESORIS', 48, { b: 800, c: '#fff' });
  s += kotak(0, 1.62, .6768, .95, '#f3dc92', `stroke="${INK}" stroke-width="3.5" stroke-dasharray="13 9"`);
  s += T(cx, Y(1.74), 'BESAR', 34, { b: 800, c: '#4a3a00' }) + T(cx, Y(1.74) + 38, 'syal, bendera', 25, { b: 500, c: '#4a3a00' }) + T(cx, Y(1.74) + 72, '68 × 95 cm', 25, { b: 600, c: '#4a3a00' });
  s += kotak(0, .8, 1.3, .07, '#8a5a33') + kotak(-.6, .38, .05, .77, '#444') + kotak(.6, .38, .05, .77, '#444') + kotak(0, .88, 1.28, .09, '#222');
  for (const [i, x] of [-.48, -.16, .16, .48].entries()) { const y = .925 + .165; s += kotak(x, y, .3, .33, '#151515') + kotak(x, y, .3 - .03, .3, i === 0 ? '#f7b7dc' : '#d9d6cc'); }
  s += T(X(-.48), Y(1.09) + 9, 'KECIL', 24, { b: 800, c: '#7a1757' });
  s += L(X(.35), Y(2.095), X(.72), Y(2.095), '#aaa', 2, '7 7') + L(X(.64), Y(1.145), X(.72), Y(1.145), '#aaa', 2, '7 7') + ukur(X(.70), Y(2.095), X(.70), Y(1.145)) + T(X(.74), Y(1.6), '95 cm', 25, { b: 700, c: POP, a: 'start' });
  s += ukur(X(-.68), Y(1.24), X(-.68), Y(.94)) + T(X(-.72), Y(1.09) + 9, '30 × 30 cm', 25, { b: 700, c: POP, a: 'end' });
  const kol = (x, judul, px, isi) => `<rect x="${x}" y="1050" width="520" height="424" rx="26" fill="#fffdf4" stroke="${INK}" stroke-width="4"/>` + T(x + 32, 1106, judul, 31, { a: 'start', b: 800 }) + T(x + 32, 1146, px, 27, { a: 'start', b: 700, c: POP }) + daftar(x + 32, 1200, isi, 22.5, 42);
  s += kol(64, 'KECIL, di atas meja', '1200 × 1200 px (harus kotak)', ['Topi, gantungan kunci, stiker, pin.', 'Kotak BESAR di admin tidak dicentang.', 'Tampil berbingkai hitam.', 'Isi latarnya sampai penuh.', 'Bagian transparan bisa jadi hitam.', 'Gambar tidak kotak akan gepeng.']);
  s += kol(616, 'BESAR, di tembok', '1200 × 1684 px', ['Syal, bendera, spanduk.', 'Kotak BESAR di admin dicentang.', 'Tanpa bingkai, latar transparan.', 'Isi kanvas selebar mungkin.', 'Bagian kosong ikut dihitung.', '3 barang: 56 cm, 4 barang: 42 cm.']);
  s += T(64, 1536, 'Gambar di layer baru, sembunyikan garis merah muda, simpan PNG, lalu unggah.', 26, { a: 'start', b: 600 });
  s += T(64, 1582, 'Ukuran berkas di bawah 2 MB. Gambar ini hanya patokan, jangan ikut diekspor.', 25, { a: 'start', b: 500, c: POP });
  return svg(1200, 1714, s, '#fff');
}

// Banner beranda toko (sama di FvcktheRules tema Default dan Gloriam), dari style.css: tinggi clamp(210px, 32vw, 380px), foto dipotong dari tengah.
// HP 390 px = 1,86 : 1 (hampir utuh). Laptop 1440 px = 3,8 : 1, jadi hanya pita tengah setinggi 422 dari 860 px yang terlihat.
function kanvasBanner({ w, h }) {
  const y1 = 219, y2 = 641, xT = 960, yT = 430, abu = `fill="${PINK}" opacity=".16"`;
  let s = `<rect width="${w}" height="${y1}" ${abu}/><rect y="${y2}" width="${w}" height="${h - y2}" ${abu}/>`;
  s += L(0, y1, w, y1, PINK, 4, '18 13') + L(0, y2, w, y2, PINK, 4, '18 13');
  s += `<path d="M0 ${yT}H${xT}V${h}" fill="none" stroke="${POP}" stroke-width="4" stroke-dasharray="18 13"/>`;
  s += `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" fill="none" stroke="${PINK}" stroke-width="8" stroke-dasharray="30 17"/>`;
  s += T(w / 2, 66, 'SEMBUNYIKAN LAYER INI SAAT EKSPOR', 34, { b: 800, c: PINK, halo: '#fff' }) + T(w / 2, 112, `banner ${w} × ${h} px`, 28, { b: 500, c: PINK, halo: '#fff' });
  s += T(w / 2, 178, 'terlihat di HP, terpotong di laptop', 28, { b: 600, c: PINK, halo: '#fff' }) + T(1280, 760, 'terlihat di HP, terpotong di laptop', 28, { b: 600, c: PINK, halo: '#fff' });
  s += T(w / 2, 318, 'TARUH GAMBAR UTAMA DI SINI', 42, { b: 800, c: PINK, halo: '#fff' }) + T(w / 2, 364, 'terlihat di HP dan laptop', 28, { b: 500, c: PINK, halo: '#fff' });
  return svg(w, h, s + T(xT / 2, 540, 'TEMPAT JUDUL DAN TOMBOL', 36, { b: 800, c: POP, halo: '#fff' }) + T(xT / 2, 586, 'jangan taruh tulisan atau logo di sini', 28, { b: 500, c: POP, halo: '#fff' }));
}

// Titik per meter (pHYs), supaya aplikasi desain membaca lebar kanvas dalam cm yang benar.
function beriUkuran(buf, ppm) {
  const isi = Buffer.alloc(21); isi.writeUInt32BE(9, 0); isi.write('pHYs', 4, 'latin1'); isi.writeUInt32BE(ppm, 8); isi.writeUInt32BE(ppm, 12); isi[16] = 1; isi.writeUInt32BE(crc32(isi.subarray(4, 17)), 17);
  return Buffer.concat([buf.subarray(0, 33), isi, buf.subarray(33)]);
}

const BERKAS = [
  ['kanvas-kaos-1200x1714.png', KAOS, kanvas(KAOS, { halus: 1, tebal: 5, ukuran: 'kanvas kaos 1200 × 1714 px = 28 × 40 cm', bawah: 'desain pendek? taruh di atas, sisanya biarkan kosong' })],
  ['patokan-kaos.png', { w: 1200, h: 1714 }, patokanKaos()],
  ['kanvas-aksesoris-kecil-1200x1200.png', KECIL, kanvas(KECIL, { halus: 1, tebal: 5, ukuran: 'aksesoris KECIL 1200 × 1200 px = 30 × 30 cm', bawah: 'isi latar sampai penuh, jangan transparan' })],
  ['kanvas-aksesoris-besar-1200x1684.png', BESAR, kanvas(BESAR, { halus: 5, tebal: 10, ukuran: 'aksesoris BESAR 1200 × 1684 px = 68 × 95 cm', bawah: 'latar transparan, isi selebar mungkin' })],
  ['patokan-aksesoris.png', { w: 1200, h: 1714 }, patokanAksesoris()],
  ['kanvas-banner-1600x860.png', { w: 1600, h: 860 }, kanvasBanner({ w: 1600, h: 860 })],
];
const b = await chromium.launch();
for (const [nama, u, html] of BERKAS) {
  const p = await b.newPage({ viewport: { width: u.w, height: u.h } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: DIR + nama, omitBackground: true });
  if (u.cm) writeFileSync(DIR + nama, beriUkuran(readFileSync(DIR + nama), Math.round(u.w / u.cm * 100)));
  await p.close(); console.log(nama);
}
await b.close();
