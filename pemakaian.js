/* pemakaian.js: halaman "Pemakaian Kuota". Hanya membaca. Angka datang dari:
   fvck-ai /pemakaian (AI, Cloudflare, Firebase), fvck-pay /kirim/pemakaian (ongkir), API publik GitHub, berkas catatan repo prediksi, catatan Gemini di Firestore jurnal (pakai login menu Jurnal), dan sisa email dari Apps Script pesanan.
   Tidak ada kunci di sini: Worker memeriksa login admin, semua rahasia disimpan di Worker. */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { STORE, AI_WORKER } from "./insight-config.js";
import { PAYMENT_API } from "./web-payment-config.js";
import { susun, angka, jamWib, tglWib, lagi, GRUP } from "./pemakaian-data.js?v=5";
import { firebaseConfig as JURNAL } from "./jurnal-firebase-config.js";
const app = document.querySelector("#app");
const el = (t, c, ...isi) => { const e = document.createElement(t); if (c) e.className = c; e.append(...isi.filter(x => x !== null && x !== undefined && x !== "")); return e; };
const CARA = { auto: "Terbaca otomatis", hitung: "Dihitung sendiri", buka: "Tidak bisa dibaca", bebas: "Tidak perlu dipantau" };
let user = null, sibuk = false;

/* ---- ambil data ---- */
const ambil = async (u, o) => { const r = await fetch(u, { signal: AbortSignal.timeout(20000), ...o }); if (!r.ok) throw new Error(r.status); return r.json(); };
const simpanan = async (kunci, umur, f) => {   // GitHub membatasi 60 permintaan per jam: simpan setengah jam di perangkat ini
  try { const s = JSON.parse(localStorage.getItem(kunci)); if (s && Date.now() - s.waktu < umur) return s; } catch { /* abaikan */ }
  const v = await f(); try { localStorage.setItem(kunci, JSON.stringify(v)); } catch { /* penuh atau dilarang */ } return v;
};
const REPO = ["diasadhityap-del/fcktherules", "jogloomahsawah-rgb/jurnal", "fvcktherules3404-sketch/prediksi", "BolaSepak/city"];
const github = () => simpanan("pakaiGithub1", 18e5, async () => {
  const bulan = new Date().toISOString().slice(0, 8) + "01", repo = {};
  await Promise.all(REPO.map(async r => { try { repo[r.split("/")[1]] = (await ambil(`https://api.github.com/repos/${r}/actions/runs?per_page=1&created=%3E%3D${bulan}`)).total_count; } catch { /* repo ini dilewati */ } }));
  if (!Object.keys(repo).length) throw new Error("github");
  return { waktu: Date.now(), repo };
});
const bola = async () => { const d = "https://raw.githubusercontent.com/fvcktherules3404-sketch/prediksi/main/data/cache/", [usage, tavily, gemini] = await Promise.all(["usage.json", "tavily_usage.json", "gemini_usage.json"].map(f => ambil(d + f).catch(() => null))); return { usage, tavily, gemini, waktu: Date.now() }; };
const namaApp = (c, n) => getApps().find(a => a.name === n) || initializeApp(c, n);
/* Login menu Jurnal tersimpan di perangkat dengan nama app yang sama. null = belum login atau gagal, {} = belum ada catatan. */
async function jurnal() {
  const a = getAuth(namaApp(JURNAL, "jurnalAdmin")); await a.authStateReady(); if (!a.currentUser) return null;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${JURNAL.projectId}/databases/(default)/documents/settings/aiUsage`, { headers: { Authorization: "Bearer " + await a.currentUser.getIdToken() }, signal: AbortSignal.timeout(20000) });
  if (r.status === 404) return {}; if (!r.ok) return null;
  return Object.fromEntries(Object.entries((await r.json()).fields || {}).map(([k, v]) => [k, v.stringValue ?? Number(v.integerValue ?? v.doubleValue)]));
}
// Apps Script pesanan (alamat yang sama dengan web-firebase.js). GET hanya mengembalikan sisa jatah email; sebelum doGet dipasang jawabannya bukan JSON.
const EMAIL = "https://script.google.com/macros/s/AKfycbypW_Y9MnUwXrC0kePXDn-IkSmYW23a5--sMcjzLBahNcXsq9XXsmP3MSPYYnKBd3x56g/exec";
const email = async () => { const v = await ambil(EMAIL); return Number.isFinite(v.sisa) ? { sisa: v.sisa, waktu: Date.now() } : null; };
async function kumpulkan() {
  const H = { Authorization: "Bearer " + await user.getIdToken() };
  const [ai, kirim, gh, b, jr, em] = (await Promise.allSettled([
    ambil(AI_WORKER + "/pemakaian", { headers: H }),
    ambil(PAYMENT_API + "/kirim/pemakaian", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: "{}" }).then(x => ({ ...x, diambil: Date.now() })),
    github(), bola(), jurnal(), email()
  ])).map(x => x.status === "fulfilled" ? x.value : null);
  return { ai, kirim, github: gh, bola: b, jurnal: jr, email: em };
}

/* ---- tampilan ---- */
const meter = b => { const m = el("div", "meter " + b.tingkat), i = el("i"); i.style.width = b.persen + "%"; m.append(i); m.setAttribute("role", "img"); m.setAttribute("aria-label", Math.round(b.persen) + " persen terpakai"); return m; };
const persen = p => p > 0 && p < 1 ? "kurang dari 1%" : Math.round(p) + "%";
const kapanReset = (b, now) => b.resetTeks ? (b.reset ? "Reset t" + b.resetTeks.slice(1) : "Reset: " + b.resetTeks) + (b.berikut ? ", " + lagi(b.berikut - now) : "") : "";
const pembaruan = (t, now) => !t ? "" : now - t < 9e4 ? "baru saja" : now - t < 864e5 && tglWib(t) === tglWib(now) ? "jam " + jamWib(t) : tglWib(t) + " jam " + jamWib(t);
function kaki(b, now, tautan = true, cap = true) {
  const k = el("div", "kaki", !cap ? null : el("span", "cap " + b.cara, CARA[b.cara]), cap && b.waktu ? el("span", "", "Diperbarui " + pembaruan(b.waktu, now)) : null, b.akun && tautan ? el("span", "akun", "Login: ", el("b", "", b.akun)) : null);
  if (b.link && tautan) { const a = el("a", "", b.link[1]); a.href = b.link[0]; a.target = "_blank"; a.rel = "noopener"; k.append(a); }
  return k;
}
/* sama = baris pertama kelompok yang jam reset dan cara bacanya sudah ditulis sekali di atas (Cloudflare, Firebase), jadi tidak diulang di tiap baris. */
function kartuBaris(b, now, sama) {
  const kiri = el("b", "", b.nama), kanan = el("span");
  if (b.n === null) kanan.append(el("small", "", b.batasTeks || (b.batas ? "batas " + angka(b.batas) + " " + b.satuan : "")));
  else { kanan.append(angka(b.n)); kanan.append(el("small", "", b.batas ? " dari " + angka(b.batas) + " " + b.satuan + " (" + persen(b.persen) + ")" : " " + b.satuan)); }
  const ulangReset = sama && sama.resetTeks === b.resetTeks, ulangKaki = sama && sama.cara === b.cara && (!sama.link || !b.link || sama.link[0] === b.link[0]);
  return el("div", "baris", el("div", "kepala", kiri, kanan), b.persen !== null ? meter(b) : null, ulangReset ? null : el("p", "reset", kapanReset(b, now)), b.ket ? el("p", "", b.ket) : null, b.info ? el("p", "", b.info) : null, ulangKaki ? (b.link && !sama.link ? kaki(b, now, true, false) : null) : kaki(b, now));
}
function langkah(l) {
  if (typeof l === "string") return el("li", "", l);
  const isi = [l.t];
  if (l.salin) { const t = el("button", "salin", "Salin"); t.type = "button"; t.onclick = async () => { try { await navigator.clipboard.writeText(l.salin); t.textContent = "Tersalin"; } catch { t.textContent = "Tekan lama teksnya"; } setTimeout(() => { t.textContent = "Salin"; }, 2000); }; isi.push(el("div", "kode", el("code", "", l.salin), t)); }
  if (l.link) { const a = el("a", "", l.link[1]); a.href = l.link[0]; a.target = "_blank"; a.rel = "noopener"; isi.push(el("div", "", a)); }
  return el("li", "", ...isi);
}
function gambar(raw) {
  const now = Date.now(), s = susun(raw, now), isi = [el("h1", "", "Pemakaian Kuota")];
  const t = el("button", "btn", "Perbarui"); t.onclick = muat;
  isi.push(el("div", "atas", el("p", "redup", "Semua jam memakai WIB. Dibuka jam " + jamWib(now) + "."), t));
  if (s.dekat.length) isi.push(el("h2", "", "Paling dekat habis"), el("div", "dekat", ...s.dekat.map(b => el("div", b.tingkat, el("b", "", b.nama), el("strong", "", persen(b.persen), el("small", "", angka(b.n) + " dari " + angka(b.batas))), meter(b), el("p", "", kapanReset(b, now))))));
  isi.push(el("section", "kartu", el("h2", "", "Kapan jatahnya penuh lagi"), el("ul", "jadwal", ...s.jadwal.map(j => el("li", "", el("b", "", j.kapan), el("em", "", lagi(j.t - now)), el("span", "", j.siapa), j.ket ? el("small", "", j.ket) : null)))));
  if (s.kurang.length) isi.push(el("section", "kartu sambung", el("h2", "", "Belum tersambung"), el("p", "redup", "Angka ini baru muncul setelah langkahnya kamu lakukan sekali."), ...s.kurang.map(k => el("details", "", el("summary", "", k.judul), el("ol", "", ...k.langkah.map(langkah))))));
  isi.push(el("div", "dua", ...GRUP.map(([id, nama]) => {
    const isiGrup = s.baris.filter(b => b.grup === id), a = isiGrup[0], sama = id === "cf" ? a : id === "fb" ? { ...a, link: null } : null;
    return el("section", "kartu", el("h2", "", nama), sama ? el("div", "umum", el("p", "reset", kapanReset(a, now)), kaki(a, now, id === "cf")) : null, ...isiGrup.map(b => kartuBaris(b, now, sama)));
  })));
  isi.push(el("div", "arti", el("div", "", el("span", "cap auto", CARA.auto), " angka langsung dari penyedianya."), el("div", "", el("span", "cap hitung", CARA.hitung), " dicatat web kamu sendiri, mulai dihitung sejak fitur ini tayang."), el("div", "", el("span", "cap buka", CARA.buka), " hanya bisa dilihat di dashboard penyedianya, atau belum tersambung."), el("div", "", el("span", "cap bebas", CARA.bebas), " tidak ada jatah harian yang bisa habis."), el("div", "", "Batas Cloudflare dan Firebase di sini berlaku untuk paket gratis.")));
  app.replaceChildren(...isi);
}
async function muat() {
  if (sibuk || !user) return;
  sibuk = true; const t = app.querySelector(".btn"); if (t) { t.disabled = true; t.textContent = "Memuat…"; } else app.replaceChildren(el("p", "redup", "Memuat…"));
  try { gambar(await kumpulkan()); } catch { app.replaceChildren(el("p", "redup", "Gagal memuat. Tutup lalu buka lagi menu ini.")); } finally { sibuk = false; }
}
window.pemakaianTab = t => { window.__pemakaianTab = t; }; window.pemakaianTab("kuota");

onAuthStateChanged(getAuth(getApps().find(a => a.name === "fvckAdminApp") || initializeApp(STORE, "fvckAdminApp")), u => { user = u; if (u) muat(); else app.replaceChildren(el("p", "redup", "Masuk dulu lewat halaman admin.")); });
