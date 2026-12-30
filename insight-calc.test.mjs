// Jalankan: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { rapi } from "./insight-calc.js";

test("rapi: tanda Markdown jadi tulisan rapi", () => {
  assert.equal(rapi("4. **Konversi**\n   - **Solusi:** (*xerox art*).\n\n---\n\n## Judul\n* satu"), "4. <b>Konversi</b>\n   • <b>Solusi:</b> (<i>xerox art</i>).\n\n<b>Judul</b>\n• satu");
});
test("rapi: teks biasa dan HTML yang sudah di-escape tidak berubah", () => {
  for (const t of ["3 * 4 * 5 = 60", "Rp150.000 - Rp170.000", "a*b*c", "&lt;img src=x&gt;"]) assert.equal(rapi(t), t);
});
