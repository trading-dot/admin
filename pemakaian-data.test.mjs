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
  assert.ok(s.baris.length > 20); assert.ok(s.baris.every(b => b.n === null && b.persen === null && b.cara === "buka" && b.waktu === null)); assert.deepEqual(s.dekat, []); assert.equal(s.kurang.length, 2);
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
  assert.equal(s.baris[0].n, 7900); assert.equal(s.kurang.length, 2); assert.match(s.kurang[0].langkah.join(" "), /CF_ANALYTICS_TOKEN/);
});
test("catatan bola dari hari atau bulan lalu dihitung nol lagi", () => {
  const s = susun({ bola: { waktu: T, usage: { date: "2026-12-28", keys: { a: { used: 90, remaining: 10 } } }, tavily: { month: "2026-11", keys: { a: { used: 900 } } } } }, T), f = n => s.baris.find(b => b.nama.startsWith(n));
  assert.equal(f("API-Football").n, 0); assert.equal(f("Tavily").n, 0);
});
