// node --test  (tanpa jaringan, semua angka fiktif)
import test from "node:test";
import assert from "node:assert/strict";
import { berikutnya, teksReset, susun, lagi, GRUP, jadwal } from "./pemakaian-data.js";
import { contoh } from "./pemakaian-contoh.js";
const T = Date.parse("2026-12-29T16:30:00Z"), iso = x => new Date(x).toISOString().slice(0, 16);

test("jam reset", () => {
  assert.equal(iso(berikutnya("utc", T)), "2026-12-30T00:00"); assert.equal(teksReset("utc", T), "Tiap hari jam 07.00 WIB");
  assert.equal(iso(berikutnya("pasifik", T)), "2026-12-30T08:00"); assert.equal(teksReset("pasifik", T), "Tiap hari jam 15.00 WIB");
  assert.equal(teksReset("pasifik", Date.parse("2027-07-01T00:00:00Z")), "Tiap hari jam 14.00 WIB");
  assert.equal(iso(berikutnya("wib", T)), "2026-12-29T17:00"); assert.equal(teksReset("wib", T), "Tiap hari jam 00.00 WIB");
  assert.equal(iso(berikutnya("bulanWib", T)), "2026-12-31T17:00"); assert.equal(iso(berikutnya("bulanWib", Date.parse("2026-12-31T18:00:00Z"))), "2027-01-31T17:00");
  assert.equal(teksReset("bulanWib", T), "Tiap tanggal 1 jam 00.00 WIB"); assert.equal(teksReset("bulanUtc", T), "Tiap tanggal 1 jam 07.00 WIB");
  assert.equal(iso(berikutnya("utc", Date.parse("2026-12-30T00:00:00Z"))), "2026-12-31T00:00");
  assert.equal(jadwal(T)[0].jenis, "wib"); assert.equal(lagi(90 * 6e4), "1 jam 30 menit lagi"); assert.equal(lagi(3 * 864e5), "3 hari lagi");
});
test("semua kosong: tidak ada satu angka pun yang dikarang", () => {
  const s = susun({}, T);
  assert.ok(s.baris.length > 20); assert.ok(s.baris.every(b => b.n === null && b.persen === null && (b.cara === "buka" || b.cara === "bebas") && b.waktu === null)); assert.deepEqual(s.dekat, []); assert.equal(s.kurang.length, 4);
});
test("contoh lengkap: urut dari yang paling dekat habis, tidak ada yang kurang", () => {
  const s = susun(contoh(T), T);
  assert.deepEqual(s.dekat.map(b => b.nama), ["Coba di badanmu (cek foto AI)", "Cloudflare AI (semua fitur)", "Simpanan KV, tulis"]);
  assert.equal(s.dekat[0].tingkat, "bahaya"); assert.equal(s.dekat[2].tingkat, "waspada"); assert.equal(s.kurang.length, 0);
  assert.ok(s.baris.every(b => b.resetTeks && GRUP.some(g => g[0] === b.grup) && !/undefined|NaN|null/.test(JSON.stringify([b.ket, b.info, b.resetTeks]))));
  assert.equal(s.baris.find(b => b.nama === "Groq").n, 21);
});
test("token belum diisi: Cloudflare dan Firebase kosong, cek foto tetap terbaca, langkahnya muncul", () => {
  const s = susun(contoh(T, false), T);
  assert.ok(s.baris.filter(b => b.grup === "cf" || b.grup === "fb").every(b => b.n === null));
  assert.equal(s.baris[0].n, 7900); assert.equal(s.kurang.length, 5); assert.equal(s.kurang[0].langkah[1].salin, "CF_ANALYTICS_TOKEN");
  const fb = s.kurang.find(k => k.judul.startsWith("Angka Firebase")); assert.equal(fb.langkah[0].salin, "contoh@contoh.iam.gserviceaccount.com"); assert.equal(fb.langkah.filter(l => l.t && l.link).length, 4);
  for (const l of s.kurang.flatMap(k => k.langkah)) if (l.t && l.link) assert.ok(l.link[0].startsWith("https://"));
});
test("catatan bola dari hari atau bulan lalu dihitung nol lagi", () => {
  const s = susun({ bola: { waktu: T, usage: { date: "2026-12-28", keys: { a: { used: 90, remaining: 10 } } }, tavily: { month: "2026-11", keys: { a: { used: 900 } } } } }, T), f = n => s.baris.find(b => b.nama.startsWith(n));
  assert.equal(f("API-Football").n, 0); assert.equal(f("Tavily").n, 0);
});
test("Gemini jurnal dan prediksi: catatan hari lain jadi nol, belum pernah dicatat tetap kosong", () => {
  const f = (raw, n) => susun(raw, T).baris.find(b => b.nama === n), J = "Gemini di jurnal", P = "Gemini di prediksi bola";
  assert.equal(f(contoh(T), J).n, 12); assert.equal(f(contoh(T), P).n, 38); assert.match(f(contoh(T), P).info, /^2 /);
  assert.equal(f({ jurnal: { day: "2026-12-28", n: 9, failed: 9, at: 1 } }, J).n, 0); assert.equal(f({ jurnal: { day: "2026-12-28", n: 9, failed: 9, at: 1 } }, J).info, "");
  assert.equal(f({ jurnal: {} }, J).n, null); assert.match(f({ jurnal: {} }, J).ket, /jadwal/); assert.match(f({}, J).ket, /menu Jurnal/); assert.ok(!susun({ jurnal: {} }, T).kurang.some(k => /jurnal/.test(k.judul)));
});
test("email, akun kota, API Google mati, dan akun Cloudflare yang macet", () => {
  const e = sisa => susun({ email: { sisa, waktu: T } }, T).baris.find(b => b.nama.startsWith("Email")); assert.deepEqual([e(91).n, e(91).batas, e(1490).n, e(1490).batas, e(0).n], [9, 100, 10, 1500, 100]);
  const c = contoh(T, false); c.ai.cloudflare = { status: "ok", akun: { kota: { status: "ok", permintaan: 5 } } }; c.ai.firestore = { toko: { status: "mati" } };
  const s = susun(c, T); assert.equal(s.baris.find(b => b.nama.startsWith("Akun kota")).n, 5); assert.deepEqual(s.kurang.slice(0, 2).map(k => k.judul), ["Angka Cloudflare", "Angka Firebase"]); assert.ok(!s.kurang.some(k => /kota/.test(k.judul)));
  c.ai.cloudflare.akun = { toko: { status: "gagal" }, wfactory: { status: "ok" } }; assert.equal(susun(c, T).kurang[0].judul, "Angka Cloudflare akun toko");
});
test("Firebase butuh tagihan: tidak disuruh memasang izin, barisnya mengarah ke dashboard; gagal dan ditolak dibedakan", () => {
  const c = contoh(T, true), t = { status: "tagihan", kode: 403 }, fb = s => s.kurang.filter(k => /Firebase/.test(k.judul));
  c.ai.firestore = { toko: t, keuangan: t, jurnal: t, kota: t }; let s = susun(c, T);
  assert.equal(fb(s).length, 0); const b = s.baris.find(x => x.nama === "Keuangan, baca"); assert.equal(b.n, null); assert.equal(b.cara, "buka"); assert.equal(s.baris.filter(x => /berbayar/.test(x.ket)).length, 1); assert.match(b.link[0], /keuangan-fvck/);
  c.ai.firestore = { toko: { status: "gagal", kode: 500 }, keuangan: { status: "ditolak", kode: 403, alasan: "Permission denied" }, jurnal: t, kota: t }; s = susun(c, T);
  assert.deepEqual(fb(s).map(k => k.judul), ["Angka Firebase (Keuangan)", "Angka Firebase sedang gagal dibaca (Toko)"]); assert.match(fb(s)[1].langkah[0], /500/); assert.equal(fb(s)[0].langkah.at(-1), "Jawaban Google: Permission denied"); assert.equal(fb(s)[1].langkah.length, 1);
});

test("tiap proyek Firebase memberi petunjuk akun, tanpa alamat email lengkap (repo ini publik)", () => {
  const b = susun(contoh(T, true), T).baris.filter(x => x.grup === "fb" && x.link);
  assert.equal(b.length, 4); assert.equal(new Set(b.map(x => x.akun)).size, 4);
  for (const x of b) { assert.match(x.akun, /…/); assert.doesNotMatch(x.akun, /@/); }
});
test("Cloudinary: dua akun dengan petunjuk login, alamat email lengkap tidak ikut tertulis", () => {
  const c = susun({}, T).baris.filter(b => b.nama.startsWith("Cloudinary")); assert.equal(c.length, 2);
  assert.ok(c.every(b => b.akun.includes("…") && b.n === null)); assert.ok(!/@/.test(JSON.stringify(susun({}, T).baris)));
});
