/* pemakaian-data.js: isi halaman Pemakaian Kuota. Murni (tanpa DOM dan jaringan), dites lewat pemakaian-data.test.mjs.
   Batas dan jam reset diambil dari dokumentasi resmi (dicek 29 Des 2026). Aturan: angka yang tidak bisa dibaca TIDAK ditebak, barisnya ditandai "Buka dashboard". */
export const WIB = "Asia/Jakarta", PASIFIK = "America/Los_Angeles";
const JAM = 36e5, HARI = 24 * JAM;
const bagian = (t, zona) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zona, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric" }).formatToParts(t).map(p => [p.type, +p.value]));

/* Kapan jatah penuh lagi. Jenis: utc (tiap hari 00.00 UTC), pasifik (tiap hari tengah malam waktu Pasifik), wib (tiap hari 00.00 WIB), bulanUtc, bulanWib. */
export function berikutnya(jenis, now) {
  if (jenis === "utc") return (Math.floor(now / HARI) + 1) * HARI;
  if (jenis === "wib") return (Math.floor((now + 7 * JAM) / HARI) + 1) * HARI - 7 * JAM;
  if (jenis === "pasifik") { let t = (Math.floor(now / JAM) + 1) * JAM; for (let i = 0; i < 26 && bagian(t, PASIFIK).hour !== 0; i++) t += JAM; return t; }
  if (jenis === "bulanUtc") { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); }
  if (jenis === "bulanWib") { const d = new Date(now + 7 * JAM); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - 7 * JAM; }
  return null;
}
export const jamWib = t => { const b = new Intl.DateTimeFormat("en-GB", { timeZone: WIB, hour: "2-digit", minute: "2-digit" }).format(t); return b.replace(":", "."); };
export const tglWib = t => new Intl.DateTimeFormat("id-ID", { timeZone: WIB, day: "numeric", month: "short" }).format(t);
export const lagi = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? m + " menit lagi" : m < 48 * 60 ? Math.floor(m / 60) + " jam" + (m % 60 && m < 600 ? " " + (m % 60) + " menit" : "") + " lagi" : Math.round(m / 1440) + " hari lagi"; };
export const angka = n => new Intl.NumberFormat("id-ID", { maximumFractionDigits: n < 100 ? 1 : 0 }).format(n);
export function teksReset(jenis, now) {
  const t = berikutnya(jenis, now); if (!t) return "";
  return (jenis.startsWith("bulan") ? "Tiap tanggal 1 jam " : "Tiap hari jam ") + jamWib(t) + " WIB";
}

export const GRUP = [["ai", "AI"], ["kirim", "Ongkir dan email"], ["cf", "Cloudflare"], ["fb", "Firebase"], ["gh", "GitHub"], ["bola", "Data bola"], ["lain", "Gambar"]];
const CF = "https://dash.cloudflare.com/", FBU = p => `https://console.firebase.google.com/project/${p}/usage`, AIS = "https://aistudio.google.com/usage";

const hariPasifik = t => new Intl.DateTimeFormat("en-CA", { timeZone: PASIFIK }).format(t);
// Isi keempat: petunjuk akun Google pemilik proyek. Repo ini publik, jadi alamat lengkapnya jangan ditulis di sini.
export const PROYEK = [["toko", "Toko", "fvcktherules-store", "diasa…tya07"], ["keuangan", "Keuangan", "keuangan-fvck", "diasa…putra07"], ["jurnal", "Jurnal", "fvck-journal", "fvck…3404"], ["kota", "Kota", "city-fucktherules", "joglo…sawah"]];

/* raw: { ai: jawaban fvck-ai /pemakaian, kirim: jawaban fvck-pay /kirim/pemakaian, github: {waktu, repo:{nama:jumlah}}, bola: {usage, tavily, gemini, waktu},
   jurnal: {day, n, failed, at} dari Firestore jurnal ({} kalau belum pernah dicatat), email: {sisa, waktu} dari Apps Script pesanan }.
   Tiap bagian boleh kosong: null berarti belum tersambung atau gagal dibaca. */
export function susun(raw, now) {
  const A = raw.ai || {}, w = A.waktu || null, cfAda = A.cloudflare && A.cloudflare.status === "ok" ? A.cloudflare.akun : {}, toko = cfAda.toko && cfAda.toko.status === "ok" ? cfAda.toko : null, wf = cfAda.wfactory && cfAda.wfactory.status === "ok" ? cfAda.wfactory : null, kota = cfAda.kota && cfAda.kota.status === "ok" ? cfAda.kota : null;
  const hit = A.ai && A.ai.status === "ok" ? A.ai.isi : null, B = [];
  /* satu baris. n null = tidak terbaca. cara: auto (dibaca dari penyedianya), hitung (dihitung web sendiri), buka (hanya ada di dashboard), bebas (tidak ada jatah yang bisa habis, jadi tidak perlu dipantau). */
  const baris = (grup, nama, o) => { const kosong = o.cara === "buka" || o.n === null || o.n === undefined; B.push({ grup, nama, satuan: "", batas: null, reset: null, ket: "", link: null, info: "", ...o, n: kosong ? null : Number(o.n), cara: o.cara === "bebas" ? "bebas" : kosong ? "buka" : o.cara, waktu: kosong ? null : o.waktu ?? w }); };
  const cfL = [CF, "Buka Cloudflare"];

  // AI
  baris("ai", "Coba di badanmu (cek foto AI)", { n: A.coba && A.coba.status === "ok" ? A.coba.neuron : null, batas: 9000, satuan: "neuron", reset: "utc", cara: "hitung", ket: "Fitur foto di halaman produk. Berhenti sendiri di 9.000 supaya jatah Cloudflare AI tidak jebol.", link: cfL });
  baris("ai", "Cloudflare AI (semua fitur)", { n: toko && toko.neuron, batas: 10000, satuan: "neuron", reset: "utc", cara: "auto", ket: "Jatah bersama: Coba di badanmu dan AI cadangan di admin.", info: toko && toko.perModel.length ? "Paling banyak: " + toko.perModel.slice(0, 2).map(m => m[0].split("/").pop() + " " + angka(m[2])).join(", ") : "", link: cfL });
  baris("ai", "Gemini di admin", { n: hit && hit.gemini.n, satuan: "panggilan hari ini", reset: "pasifik", cara: "hitung", ket: "Tanya AI dan Kantor AI. Batas tiap model hanya terlihat di Google AI Studio.", info: hit && hit.gemini.gagal ? angka(hit.gemini.gagal) + " di antaranya gagal" : "", link: [AIS, "Buka AI Studio"] });
  // Jurnal dan prediksi mencatat panggilannya sendiri di akhir tiap jadwal. Catatan hari lain berarti hari ini belum dipakai.
  const catatan = (nama, c, hariC, n, gagal, waktu, ket, belum) => { const kini = c && hariC === hariPasifik(now), ada = c && hariC; baris("ai", nama, { n: ada ? (kini ? n : 0) : null, satuan: "panggilan hari ini", reset: "pasifik", cara: "hitung", waktu, ket: ada ? ket : ket + " " + belum, info: kini && gagal ? angka(gagal) + " di antaranya gagal" : "", link: [AIS, "Buka AI Studio"] }); };
  const gj = raw.jurnal, gp = raw.bola && raw.bola.gemini;
  catatan("Gemini di jurnal", gj, gj && gj.day, gj && gj.n, gj && gj.failed, gj && gj.at, "Berita otomatis, dicatat tiap selesai menulis.", gj ? "Muncul setelah jadwal berita berikutnya." : "Butuh login di menu Jurnal.");
  catatan("Gemini di prediksi bola", gp, gp && gp.date, gp && gp.n, gp && gp.gagal, gp && gp.waktu, "Dicatat tiap selesai menghitung prediksi.", "Muncul setelah jadwal prediksi berikutnya.");
  const g = hit && hit.groq, gi = g && g.info;
  baris("ai", "Groq", gi ? { n: gi.batas - gi.sisa, batas: gi.batas, satuan: "permintaan", cara: "auto", waktu: gi.waktu, resetTeks: "Pulih bertahap, bukan di jam tetap", info: "Angka dari jawaban Groq terakhir", ket: "Cadangan kalau Gemini penuh.", link: ["https://console.groq.com/settings/limits", "Buka Groq"] }
    : { n: hit && g.n, satuan: "panggilan hari ini", cara: "hitung", resetTeks: "Harian, jamnya tidak disebut Groq", ket: "Cadangan kalau Gemini penuh. Batasnya muncul setelah Groq dipakai sekali.", link: ["https://console.groq.com/settings/limits", "Buka Groq"] });
  baris("ai", "BansosAI", { n: hit && hit.bansos.n, satuan: "panggilan hari ini", cara: "hitung", resetTeks: "Penyedianya tidak menyebut kuota atau jam reset", ket: "Pemeriksa silang jawaban AI." });
  const j = A.anggaran && A.anggaran.status === "ok" && A.anggaran.batas ? A.anggaran : null;
  baris("ai", "Tugas terjadwal Kantor AI", { n: j && j.terpakai, batas: j ? j.batas : 120, satuan: "panggilan", reset: "wib", cara: "hitung", ket: "Batas buatan sendiri. Kalau habis, tugas jalan tanpa AI dan chat tetap jalan." });

  // Ongkir dan email
  const k = raw.kirim;
  baris("kirim", "Cek ongkir (api.co.id)", { n: k && k.n, batas: 1000, satuan: "cek", reset: "bulanWib", cara: "hitung", waktu: k && k.diambil, ket: "Yang memotong jatah cuma cek tarif yang berhasil, jadi angka Request di dashboard mereka bisa lebih besar. Kalau habis, toko dan game pindah sendiri ke RajaOngkir.", info: k ? [k.awal ? "Termasuk " + angka(k.awal) + " cek sebelum pencatatan ini mulai" : "", k.sejak ? "Dihitung sejak " + tglWib(Date.parse(k.sejak)) : "", k.saldo !== null && k.saldo !== undefined ? "Saldo Rp" + angka(k.saldo) : ""].filter(Boolean).join(". ") : "", link: ["https://dashboard.api.co.id", "Buka api.co.id"] });
  baris("kirim", "RajaOngkir (cadangan ongkir)", { cara: "buka", batasTeks: "100 panggilan per hari", resetTeks: "Harian, jamnya tidak disebut RajaOngkir", ket: "Dipakai toko dan game kalau api.co.id habis atau gagal. Satu pembeli memakai 2 sampai 3 panggilan, dan pemakaiannya hanya terlihat di dashboard mereka.", link: ["https://collaborator.komerce.id", "Buka RajaOngkir"] });
  const em = raw.email && raw.email.sisa >= 0 ? raw.email : null, bE = em && em.sisa > 100 ? 1500 : 100;
  baris("kirim", "Email pesanan (Google Apps Script)", { n: em && bE - em.sisa, batas: bE, satuan: "penerima", cara: "auto", waktu: em && em.waktu, batasTeks: "100 penerima per hari", resetTeks: "24 jam setelah email pertama, jadi jamnya berubah", ket: "Email konfirmasi pesanan dan resi.", link: ["https://script.google.com/home/executions", "Buka Apps Script"] });

  // Cloudflare
  const cf = (nama, n, batas, satuan, ket, info) => baris("cf", nama, { n, batas, satuan, reset: "utc", cara: "auto", ket, info: info || "", link: cfL });
  cf("Permintaan Worker", toko && toko.permintaan, 100000, "permintaan", "Bayar, ongkir, AI, papan obrolan, dan foto.", toko && toko.perWorker.length ? "Paling ramai: " + toko.perWorker.slice(0, 2).map(x => x[0] + " " + angka(x[1])).join(", ") : "");
  cf("Simpanan KV, tulis", toko && toko.kvTulis, 1000, "tulis", "Jatah harian paling kecil di Cloudflare.");
  cf("Simpanan KV, baca", toko && toko.kvBaca, 100000, "baca", "");
  cf("Database D1, baca", toko && toko.d1Baca, 5e6, "baris", "");
  cf("Database D1, tulis", toko && toko.d1Tulis, 100000, "baris", "");
  cf("Durable Objects", toko && toko.doMinta, 100000, "permintaan", "Papan obrolan langsung.");
  cf("Durable Objects, baris dibaca", toko && toko.doBaca, 5e6, "baris", "");
  baris("cf", "Menit rakit (Workers Builds)", { n: toko && toko.menitRakit, batas: 3000, satuan: "menit bulan ini", cara: "auto", resetTeks: "Bulanan, tanggalnya tidak disebut Cloudflare", ket: "Terpakai setiap kode Worker diterbitkan.", link: cfL });
  cf("Akun Wfactory", wf && wf.permintaan, 100000, "permintaan", "Akun terpisah, jatahnya sendiri.");
  cf("Akun kota (bolasepak)", kota && kota.permintaan, 100000, "permintaan", "Akun terpisah, jatah dan tokennya sendiri.");

  // Firebase (paket gratis Spark: 50.000 baca, 20.000 tulis, 20.000 hapus per hari per proyek)
  for (const [kunci, nama, id, akun] of PROYEK) {
    const d = A.firestore && A.firestore[kunci], x = d && d.status === "ok" ? d : null, l = [FBU(id), "Buka Firebase"];
    baris("fb", nama + ", baca", { n: x && x.baca, batas: 50000, satuan: "baca", reset: "pasifik", cara: "auto", ket: d && d.status === "tagihan" && !B.some(x => x.tagihan) ? "Google cuma memberi angka ini ke web lain kalau proyeknya berbayar. Di dashboard Firebase bisa dilihat gratis." : nama === "Toko" && x ? "Angka Firebase perkiraan dari Google, telat beberapa menit." : "", tagihan: !!d && d.status === "tagihan", akun, link: l });
    baris("fb", nama + ", tulis", { n: x && x.tulis, batas: 20000, satuan: "tulis", reset: "pasifik", cara: "auto" });
  }

  // GitHub
  const r = raw.github && raw.github.repo, isiR = r ? Object.entries(r).filter(x => typeof x[1] === "number").sort((a, b) => b[1] - a[1]) : [];
  baris("gh", "Tugas otomatis (Actions)", { n: isiR.length ? isiR.reduce((a, x) => a + x[1], 0) : null, satuan: "kali jalan bulan ini", cara: "auto", waktu: raw.github && raw.github.waktu, resetTeks: "Tidak ada jatah yang habis: gratis untuk repo publik", info: isiR.length ? isiR.map(x => x[0] + " " + angka(x[1])).join(", ") : "", link: ["https://github.com/settings/billing", "Buka GitHub"] });
  baris("gh", "Hosting web (Pages)", { cara: "bebas", batasTeks: "100 GB per bulan dan 10 terbit per jam", resetTeks: "Batas lunak, GitHub tidak menyebut tanggalnya", ket: "GitHub tidak menampilkan pemakaian lalu lintasnya di mana pun." });

  // Data bola: berkas catatan yang ditulis repo prediksi sendiri
  const b = raw.bola || {}, hariUtc = new Date(now).toISOString().slice(0, 10), pl = ["https://dashboard.api-football.com", "Buka API-Football"];
  const u = b.usage && b.usage.keys ? Object.values(b.usage.keys) : null, tv = b.tavily && b.tavily.keys ? Object.values(b.tavily.keys) : null;
  baris("bola", "API-Football", { n: u && (b.usage.date === hariUtc ? u.reduce((a, x) => a + (x.remaining >= 0 ? Math.max(0, 100 - x.remaining) : x.used || 0), 0) : 0), batas: 100 * Math.max(1, u ? u.length : 1), satuan: "permintaan", reset: "utc", anggapan: true, cara: "auto", waktu: b.waktu, ket: "Jadwal dan hasil untuk halaman prediksi.", link: pl });
  baris("bola", "Tavily (berita prediksi bola)", { n: tv && (b.tavily.month === hariUtc.slice(0, 7) ? tv.reduce((a, x) => a + (x.used || 0), 0) : 0), batas: 1000 * Math.max(1, tv ? tv.length : 1), satuan: "kredit", reset: "bulanUtc", anggapan: true, cara: "hitung", waktu: b.waktu, ket: "Hanya untuk web prediksi. Berita jurnal tidak memakai Tavily.", link: ["https://app.tavily.com", "Buka Tavily"] });
  baris("bola", "football-data.org", { cara: "bebas", batasTeks: "10 permintaan per menit", resetTeks: "Tiap menit, tidak ada batas harian", ket: "Tidak bisa habis dalam sehari." });

  // Dua akun Cloudinary, kuotanya terpisah. Petunjuk login disamarkan dengan alasan yang sama seperti PROYEK di atas.
  const awan = (nama, ket, akun) => baris("lain", nama, { cara: "buka", batasTeks: "25 kredit", resetTeks: "tidak ada tanggalnya, yang dihitung 30 hari terakhir", ket, akun, link: ["https://console.cloudinary.com", "Buka Cloudinary"] });
  awan("Cloudinary toko (dfbxrouwf)", "Foto produk, galeri, banner, logo, dan bukti bayar pelanggan. Angkanya butuh kunci induk yang juga bisa menghapus foto, jadi sengaja tidak disambungkan.", "ainin…rj22");
  awan("Cloudinary Gloriam (dpkmdjfbt)", "Foto kota dan galeri web Gloriam.", "gloriam…stand");

  for (const x of B) {
    x.persen = x.n !== null && x.batas ? Math.min(100, x.n / x.batas * 100) : null;
    x.tingkat = x.persen === null ? "" : x.persen >= 80 ? "bahaya" : x.persen >= 60 ? "waspada" : "aman";
    x.berikut = x.reset ? berikutnya(x.reset, now) : null;
    x.resetTeks = x.reset ? teksReset(x.reset, now) + (x.anggapan ? " (perkiraan)" : "") : x.resetTeks || "";
  }
  const dekat = B.filter(x => x.persen !== null && x.persen > 0).sort((a, c) => c.persen - a.persen).slice(0, 3);
  return { baris: B, dekat, jadwal: jadwal(now), kurang: kurang(raw) };
}

/* Ringkasan "reset tiap kapan jam berapa", urut dari yang paling dekat. */
export function jadwal(now) {
  return [["utc", "Cloudflare, Cloudflare AI, Coba di badanmu, API-Football"], ["pasifik", "Gemini dan Firebase"], ["wib", "Tugas terjadwal Kantor AI"], ["bulanWib", "Cek ongkir"], ["bulanUtc", "Tavily"]]
    .map(([jenis, siapa]) => ({ jenis, siapa, kapan: teksReset(jenis, now), t: berikutnya(jenis, now), ket: jenis === "pasifik" ? "Ikut jam Amerika: 15.00 WIB, jadi 14.00 WIB sekitar Maret sampai awal November." : "" }))
    .sort((a, b) => a.t - b.t);
}

/* Yang perlu dilakukan pemilik supaya angka yang masih kosong terbaca. Satu langkah = teks, atau { t, link: [alamat, tulisan] }, { t, salin: "teks" }. */
const RAHASIA = "https://dash.cloudflare.com/?to=/:account/workers/services/view/fvck-ai/production/settings";
const BUAT_TOKEN = "https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_analytics%22%2C%22type%22%3A%22read%22%7D%5D&accountId=%2A&zoneId=all&name=Pemakaian%20Kuota";
const DOGET = "function doGet() {\n  var n = Number(PropertiesService.getScriptProperties().getProperty('EMAIL_' + Utilities.formatDate(new Date(), 'GMT+7', 'yyyyMMdd')) || 0);\n  return ContentService.createTextOutput(JSON.stringify({ sisa: Math.max(0, 100 - n) }))\n    .setMimeType(ContentService.MimeType.JSON);\n}";   // memakai hitungan email yang sudah dicatat skrip pesanan, jadi tidak meminta izin baru
export function kurang(raw) {
  const o = [], A = raw.ai;
  if (!A) o.push({ judul: "Angka AI, Cloudflare, dan Firebase belum terbaca", langkah: ["Layanan AI di Cloudflare (Worker fvck-ai) belum diperbarui atau sedang tidak bisa dihubungi. Coba tombol Perbarui lagi."] });
  else {
    const akun = (A.cloudflare && A.cloudflare.akun) || {}, macet = Object.entries(akun).filter(x => x[1].status !== "ok").map(x => x[0]);
    if (!akun.toko && !akun.wfactory) o.push({ judul: "Angka Cloudflare", langkah: [
      { t: "Buka halaman token. Izinnya sudah terisi, cuma bisa membaca angka pemakaian. Tekan Continue, lalu Create Token, lalu salin tokennya.", link: [BUAT_TOKEN, "Buat token"] },
      { t: "Simpan di Worker fvck-ai, bagian Variables and Secrets, jenis Secret, dengan nama ini. Jangan dikirim lewat chat.", salin: "CF_ANALYTICS_TOKEN", link: [RAHASIA, "Buka Worker fvck-ai"] }] });
    if (macet.length) o.push({ judul: "Angka Cloudflare akun " + macet.join(" dan "), langkah: ["Token Cloudflare belum punya izin untuk akun itu, atau Cloudflare sedang tidak menjawab. Periksa pilihan akun di tokennya."] });
    // "tagihan" sengaja tidak masuk daftar: tidak ada langkah gratis yang bisa membukanya, jadi barisnya cukup mengarah ke dashboard.
    const f = A.firestore || {}, st = k => (f[k] || {}).status, mati = PROYEK.some(([k]) => st(k) === "mati"), gagal = PROYEK.filter(([k]) => st(k) === "gagal"), p = PROYEK.filter(([k]) => !st(k) || st(k) === "ditolak"), jawab = d => { const a = d.map(([k]) => (f[k] || {}).alasan).find(Boolean); return a ? ["Jawaban Google: " + a] : []; };
    if (mati) o.push({ judul: "Angka Firebase", langkah: [{ t: "Nyalakan Cloud Monitoring API sekali. Gratis, tekan Enable.", link: ["https://console.cloud.google.com/apis/library/monitoring.googleapis.com?project=fvcktherules-store", "Buka Google Cloud"] }, "Tunggu beberapa menit, lalu tekan Perbarui di sini."] });
    else if (p.length) o.push({ judul: "Angka Firebase (" + p.map(x => x[1]).join(", ") + ")", langkah: [
      A.emailSa ? { t: "Salin email akun layanan ini:", salin: A.emailSa } : "Siapkan email akun layanan yang dipakai Worker fvck-ai.",
      ...p.map(([, nama, id, akun]) => ({ t: nama + " (login " + akun + "): tekan Grant access, tempel emailnya, pilih peran Monitoring Viewer, lalu Save.", link: ["https://console.cloud.google.com/iam-admin/iam?project=" + id, "Buka izin " + nama] })),
      "Peran ini hanya bisa membaca angka pemakaian, bukan isi datanya. Kalau sudah dipasang, tunggu beberapa menit lalu tekan Perbarui.", ...jawab(p)] });
    if (gagal.length) o.push({ judul: "Angka Firebase sedang gagal dibaca (" + gagal.map(x => x[1]).join(", ") + ")", langkah: ["Tidak ada yang perlu kamu ubah. Google menjawab dengan kode " + (f[gagal[0][0]].kode || "kosong") + ". Coba tombol Perbarui beberapa menit lagi.", ...jawab(gagal)] });
  }
  if (!raw.kirim) o.push({ judul: "Hitungan cek ongkir", langkah: ["Layanan bayar (Worker fvck-pay) belum diperbarui atau sedang tidak bisa dihubungi. Hitungan mulai berjalan setelah diperbarui."] });
  if (!raw.email) o.push({ judul: "Sisa email pesanan", langkah: [
    { t: "Buka proyek Apps Script pesanan, tempel ini di baris paling bawah. Isinya cuma memberi tahu sisa jatah email.", salin: DOGET, link: ["https://script.google.com/home", "Buka Apps Script"] },
    "Tekan Deploy, Manage deployments, ikon pensil, Version: New version, lalu Deploy. Jangan pilih New deployment, karena alamatnya jadi berubah."] });
  if (!raw.jurnal) o.push({ judul: "Gemini di jurnal", langkah: ["Masuk sekali di menu Jurnal dengan akun admin jurnal di perangkat ini, lalu buka lagi halaman ini."] });
  if (A && !((A.cloudflare && A.cloudflare.akun) || {}).kota) o.push({ judul: "Angka Cloudflare akun kota (opsional)", langkah: [
    { t: "Masuk Cloudflare dengan akun kota (bolasepak), lalu buat token yang sama.", link: [BUAT_TOKEN, "Buat token"] },
    { t: "Masuk lagi dengan akun toko, lalu simpan tokennya di Worker fvck-ai sebagai Secret dengan nama ini:", salin: "CF_ANALYTICS_TOKEN_KOTA", link: [RAHASIA, "Buka Worker fvck-ai"] },
    { t: "Simpan juga Account ID akun kota sebagai Secret dengan nama ini. Account ID ada di alamat dashboard, deretan 32 huruf dan angka.", salin: "CF_AKUN_KOTA" }] });
  return o;
}
