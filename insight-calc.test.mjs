// Jalankan: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { rapi, describe, dayOf } from "./insight-calc.js";

test("rapi: tanda Markdown jadi tulisan rapi", () => {
  assert.equal(rapi("4. **Konversi**\n   - **Solusi:** (*xerox art*).\n\n---\n\n## Judul\n* satu"), "4. <b>Konversi</b>\n   • <b>Solusi:</b> (<i>xerox art</i>).\n\n<b>Judul</b>\n• satu");
});
test("rapi: teks biasa dan HTML yang sudah di-escape tidak berubah", () => {
  for (const t of ["3 * 4 * 5 = 60", "Rp150.000 - Rp170.000", "a*b*c", "&lt;img src=x&gt;"]) assert.equal(rapi(t), t);
});
test("aktivitas coba kaos memakai kalimat biasa, bukan kode", () => {
  const d = (k, x) => describe({ k, d: x, site: "gloriam" });
  assert.equal(d("coba", "Imortal Terrace"), "membuka fitur coba kaos (Imortal Terrace)");
  assert.equal(d("coba_jadi", "jadi"), "berhasil melihat hasil coba kaos di fotonya");
  assert.equal(d("coba_gagal", "gagal_lama"), "coba kaos gagal: ditunggu 1 menit tapi hasilnya belum datang");
  assert.equal(d("coba_gagal", "gagal_502"), "coba kaos gagal: ada gangguan di sistem");
});
test("dayOf: order dini hari WIB masuk tanggal dan bulan WIB (dipakai kas)", () => {
  assert.equal(dayOf(Date.parse("2026-12-31T23:44:55.644Z")), "2027-01-01");
  assert.equal(dayOf(Date.parse("2026-12-31T16:59:59.999Z")), "2026-12-31");
});
