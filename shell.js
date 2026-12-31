import { onSession, loginEmail, loginGoogle, logoutAll, email } from "./auth.js";

// ====== Struktur menu ======
// Dikelompokkan menurut pekerjaan, bukan menurut asal panelnya. Tiap baris: [panel, tab, nama di menu, ikon, kata bantu pencarian].
// panel + tab = alamat (#panel/tab) dan tidak boleh diubah: dipakai tautan antar panel dan bookmark.
const PANEL = { insight: "insight.html", web: "web.html", gloriam: "web.html?toko=gloriam", jurnal: "jurnal.html", keuangan: "keuangan.html", kota: "kota.html", game: "game.html", pemakaian: "pemakaian.html" };
const MENU = [
  { id: "jualan", label: "Jualan", open: true, items: [
    ["insight", "utama", "Beranda", "fa-house", "utama ringkasan hari ini tugas kunjungan omzet"],
    ["web", "order", "Order", "fa-box", "pesanan bayar lunas dp pelunasan bukti status minimal dp"],
    ["web", "kirim", "Pengiriman", "fa-truck", "kirim resi ongkir kirimaja jnt j&t api alamat paket"],
    ["web", "rekap", "Rekap Pesanan", "fa-clipboard-list", "jumlah kaos size ukuran warna vendor produksi"],
    ["web", "lacak", "Kabar Pre Order", "fa-bullhorn", "artikel po update timeline pantau selesai"],
    ["web", "pelanggan", "Pelanggan", "fa-users", "member pembeli akun email"] ] },
  { id: "toko", label: "Toko", open: true, items: [
    ["web", "produk", "Produk", "fa-tshirt", "kaos harga foto katalog sheet meta tambah"],
    ["web", "aksesoris", "Aksesoris", "fa-glasses", "syal scarf topi stiker"],
    ["web", "stok", "Stok", "fa-cubes", "sisa habis ukuran"],
    ["web", "ukuran", "Tabel Ukuran", "fa-ruler", "panduan ukuran lebar panjang cm size chart"],
    ["web", "voucher", "Voucher", "fa-ticket-alt", "diskon promo kode gratis ongkir"],
    ["web", "tata", "Urutan Produk", "fa-arrows-up-down", "tata letak susun posisi"],
    ["web", "tema", "Tema Web", "fa-palette", "tampilan desain template warna angin lapang default ganti"],
    ["web", "banner", "Banner", "fa-flag", "gambar depan homepage slider teks"],
    ["web", "galeri", "Galeri Toko", "fa-images", "foto"] ] },
  // Toko Gloriam: panel yang sama dengan toko FvcktheRules (web.html), tetapi membaca database Gloriam. Lihat web-toko.js.
  { id: "gloriam", label: "Gloriam", items: [
    ["gloriam", "order", "Order Gloriam", "fa-box", "pesanan bayar lunas dp bukti status"],
    ["gloriam", "kirim", "Pengiriman Gloriam", "fa-truck", "kirim resi ongkir jnt j&t alamat paket"],
    ["gloriam", "rekap", "Rekap Gloriam", "fa-clipboard-list", "jumlah kaos size ukuran warna vendor produksi"],
    ["gloriam", "lacak", "Kabar PO Gloriam", "fa-bullhorn", "pre order artikel update timeline selesai"],
    ["gloriam", "pelanggan", "Pelanggan Gloriam", "fa-users", "member pembeli akun email whatsapp customer"],
    ["insight", "aktivitas-gloriam", "Aktivitas Gloriam", "fa-shoe-prints", "pengunjung perangkat kunjungan pelacakan"],
    ["gloriam", "produk", "Produk Gloriam", "fa-tshirt", "kaos harga foto katalog tambah"],
    ["gloriam", "aksesoris", "Aksesoris Gloriam", "fa-glasses", "syal topi stiker"],
    ["gloriam", "stok", "Stok Gloriam", "fa-cubes", "sisa habis ukuran"],
    ["gloriam", "ukuran", "Tabel Ukuran Gloriam", "fa-ruler", "panduan ukuran lebar panjang cm"],
    ["gloriam", "voucher", "Voucher Gloriam", "fa-ticket-alt", "diskon promo kode gratis ongkir"],
    ["gloriam", "tata", "Urutan Gloriam", "fa-arrows-up-down", "tata letak susun posisi"],
    ["gloriam", "banner", "Banner Gloriam", "fa-flag", "gambar depan slider teks"],
    ["gloriam", "galeri", "Galeri Gloriam", "fa-images", "foto"] ] },
  { id: "uang", label: "Keuangan", open: true, items: [
    ["keuangan", "dash", "Ringkasan Kas", "fa-wallet", "dasbor saldo uang"],
    ["keuangan", "masuk", "Pemasukan", "fa-arrow-down", "uang masuk"],
    ["keuangan", "keluar", "Pengeluaran", "fa-arrow-up", "uang keluar biaya iklan"],
    ["keuangan", "kaos", "Laba Kaos", "fa-coins", "rekap kaos vendor modal untung"],
    ["keuangan", "ongkir", "Ongkir", "fa-truck-fast", "kurir selisih"] ] },
  { id: "laporan", label: "Laporan", items: [
    ["insight", "ringkasan", "Laporan Lengkap", "fa-chart-pie", "ringkasan grafik penjualan"],
    ["insight", "pengunjung", "Pengunjung", "fa-chart-line", "kunjungan statistik traffic"],
    ["insight", "aktivitas", "Aktivitas Pengunjung", "fa-shoe-prints", "pelanggan perangkat kalender"],
    ["insight", "ai", "Tanya AI", "fa-robot", "chat agen"],
    ["pemakaian", "kuota", "Pemakaian Kuota", "fa-gauge-high", "token ai ongkir cloudflare firebase github reset jatah limit"] ] },
  { id: "jurnal", label: "Jurnal", items: [
    ["jurnal", "overview", "Ringkasan Jurnal", "fa-newspaper", "overview"],
    ["jurnal", "review", "Cek Tulisan AI", "fa-list-check", "ai review draf"],
    ["jurnal", "articles", "Artikel", "fa-pen-nib", "articles berita tulisan"],
    ["jurnal", "discussion", "Diskusi", "fa-comments", "discussion post"],
    ["jurnal", "settings", "Atur Jurnal", "fa-gear", "settings pengaturan terbit otomatis"] ] },
  { id: "kota", label: "Kota & Game", items: [
    ["kota", "progres", "Progres di Kota", "fa-city", "artikel langkah pesanan"],
    ["kota", "sorotan", "Sorotan Kota", "fa-star", "spotlight"],
    ["kota", "galeri", "Foto Kota", "fa-camera", "galeri persetujuan"],
    ["game", "dindingkota", "Dinding Kota", "fa-spray-can", "grafiti"],
    ["game", "stikerkota", "Stiker Kota", "fa-note-sticky", ""],
    ["game", "dinding", "Dinding Game", "fa-spray-can", "grafiti moderasi"],
    ["game", "stiker", "Stiker Game", "fa-note-sticky", ""],
    ["game", "musik", "Musik Game", "fa-music", "lagu youtube"],
    ["game", "atur", "Pengaturan Dinding", "fa-gear", "setelan grafiti stiker persetujuan menunggu kunci hapus otomatis tertimpa blokir"] ] },
];
const KANTOR_AI = "https://ai.fucktherules.my.id";
// Tombol cepat di bawah layar HP: pekerjaan harian. Sisanya lewat tombol Menu.
const CEPAT = [["insight", "utama", "Beranda", "fa-house"], ["web", "order", "Order", "fa-box"], ["web", "kirim", "Kirim", "fa-truck"], ["keuangan", "dash", "Kas", "fa-wallet"]];

const $ = s => document.querySelector(s);
const toast = (t) => { const e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 3500); };
const SEMUA = MENU.flatMap(g => g.items.map(([cat, tab, label, icon, kata]) => ({ cat, tab, label, icon, kata, grup: g })));
const cari = (cat, tab) => SEMUA.find(x => x.cat === cat && x.tab === tab) || SEMUA.find(x => x.cat === cat) || SEMUA[0];
let cur = null;                        // {cat, tab}
const frames = {};                     // panel -> iframe
const angka = {};                      // "web/order" -> jumlah yang perlu dikerjakan (dikirim panel)

// ====== Login ======
const showErr = m => { const e = $("#loginErr"); e.textContent = m; e.style.display = m ? "block" : "none"; };
const busy = (b) => { $("#loginBtn").disabled = b; $("#googleBtn").disabled = b; $("#loginBtn").textContent = b ? "MASUK..." : "MASUK"; };
async function run(fn) {
  showErr(""); busy(true);
  try { const bad = await fn(); if (bad.length) setWarn(bad); }
  catch (e) { console.error(e); showErr(e.code === "auth/popup-closed-by-user" ? "" : "Email atau password salah."); }
  busy(false);
}
$("#loginBtn").onclick = () => run(() => loginEmail($("#adminEmail").value.trim(), $("#adminPass").value));
$("#adminPass").onkeydown = e => { if (e.key === "Enter") $("#loginBtn").click(); };
$("#googleBtn").onclick = () => run(loginGoogle);
$("#logoutBtn").onclick = async () => { await logoutAll(); };

function setWarn(bad) {
  const w = $("#warn");
  w.hidden = !bad.length;
  w.title = bad.length ? "Belum tersambung: " + bad.join(", ") + ". Cek apakah email/password sama di project itu." : "";
  if (bad.length) toast("Belum tersambung: " + bad.join(", "));
}
$("#warn").onclick = () => toast($("#warn").title);

onSession(u => {
  $("#loginPage").style.display = u ? "none" : "flex";
  $("#shell").hidden = !u;
  if (!u) {                                       // keluar: buang semua iframe supaya tidak ada data tersisa
    Object.values(frames).forEach(f => f.remove());
    for (const k in frames) delete frames[k];
    cur = null; for (const k in angka) delete angka[k]; lencana(); closeDrawer(); return;
  }
  $("#who").textContent = email() || "";
  go(...alamat());
});

// ====== Menu: tetap di kiri pada laptop, laci dari bawah pada HP ======
const drawer = $("#drawer"), backdrop = $("#backdrop"), tombolMenu = $("#menuBtn");
function openDrawer() { drawer.classList.add("open"); backdrop.classList.add("show"); tombolMenu.setAttribute("aria-expanded", "true"); }
function closeDrawer() {
  drawer.classList.remove("open"); backdrop.classList.remove("show"); tombolMenu.setAttribute("aria-expanded", "false");
  if ($("#cariMenu").value) { $("#cariMenu").value = ""; saring(""); }
}
tombolMenu.onclick = () => drawer.classList.contains("open") ? closeDrawer() : openDrawer();
backdrop.onclick = closeDrawer; $("#drawerClose").onclick = closeDrawer;
document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });

const SIMPAN = "fvck_admin_menu_v1";   // kelompok yang dibuka/ditutup, diingat di browser ini
let buka = {};
try { buka = JSON.parse(localStorage.getItem(SIMPAN) || "{}") || {}; } catch (e) { /* pakai bawaan */ }
const terbuka = g => buka[g.id] ?? !!g.open;
function aturGrup(id, v, simpan) {
  const w = document.querySelector(`.grup[data-g="${id}"]`); if (!w) return;
  w.classList.toggle("open", v); w.querySelector(".grup-h").setAttribute("aria-expanded", v);
  if (simpan) { buka[id] = v; try { localStorage.setItem(SIMPAN, JSON.stringify(buka)); } catch (e) { /* storage diblokir */ } }
}
const tombol = (x, kelas) => {
  const b = document.createElement("button");
  b.className = kelas; b.dataset.k = x.cat + "/" + x.tab;
  b.innerHTML = `<i class="fas ${x.icon}"></i><span>${x.label}</span><em hidden></em>`;
  b.onclick = () => { go(x.cat, x.tab); closeDrawer(); };
  return b;
};
function renderNav() {
  const nav = $("#nav"); nav.innerHTML = "";
  MENU.forEach(g => {
    const w = document.createElement("div"); w.className = "grup"; w.dataset.g = g.id;
    const h = document.createElement("button"); h.className = "grup-h"; h.innerHTML = `<span>${g.label.replace("&", "&amp;")}</span><i class="fas fa-chevron-down"></i>`;
    h.onclick = () => aturGrup(g.id, !w.classList.contains("open"), true);
    const isi = document.createElement("div"); isi.className = "grup-isi";
    SEMUA.filter(x => x.grup === g).forEach(x => isi.append(tombol(x, "item")));
    w.append(h, isi); nav.append(w); aturGrup(g.id, terbuka(g));
  });
  const a = document.createElement("a");
  a.className = "item luar"; a.href = KANTOR_AI; a.target = "_blank"; a.rel = "noopener";
  a.innerHTML = '<i class="fas fa-building"></i><span>Kantor AI</span><i class="fas fa-arrow-up-right-from-square ext"></i>';
  nav.append(a);
  const bar = $("#cepat");
  CEPAT.forEach(([cat, tab, label, icon]) => bar.insertBefore(tombol({ cat, tab, label, icon }, "cepat"), tombolMenu));
}
// Cari menu: cocok dengan nama atau kata bantu (mis. "resi" -> Pengiriman)
function saring(q) {
  q = q.trim().toLowerCase(); $("#nav").classList.toggle("mencari", !!q);
  let ada = 0;
  document.querySelectorAll("#nav .item[data-k]").forEach(b => {
    const x = SEMUA.find(m => m.cat + "/" + m.tab === b.dataset.k), ok = !q || (x.label + " " + x.kata + " " + x.grup.label).toLowerCase().includes(q);
    b.hidden = !ok; if (ok) ada++;
  });
  document.querySelectorAll("#nav .grup").forEach(w => { w.hidden = !!q && !w.querySelector(".item:not([hidden])"); });
  $("#navKosong").hidden = ada > 0;
}
$("#cariMenu").oninput = e => saring(e.target.value);
$("#cariMenu").onkeydown = e => { if (e.key === "Enter") { const b = document.querySelector("#nav .item[data-k]:not([hidden])"); if (e.target.value.trim() && b) b.click(); } };

function lencana() {
  document.querySelectorAll("[data-k]").forEach(b => { const n = angka[b.dataset.k] || 0, e = b.querySelector("em"); e.textContent = n > 99 ? "99+" : n; e.hidden = !n; });
}

// ====== Navigasi ke panel ======
// Alamat: #panel/tab atau #panel/tab/saringan (mis. #web/order/dp = tab Order, hanya yang DP)
const alamat = () => location.hash.replace(/^#/, "").split("/");
function go(cat, tab, arg) {
  const x = cari(cat, tab), pesan = { fvck: "tab", tab: x.tab, arg: arg || "" };
  let f = frames[x.cat];
  if (!f) {                                        // buat iframe saat pertama dibuka, lalu dibiarkan hidup (state tidak hilang)
    f = document.createElement("iframe");
    f.title = x.label; f.dataset.cat = x.cat;
    f.src = PANEL[x.cat] + "#" + x.tab;
    f.onload = () => f.contentWindow.postMessage({ fvck: "tab", tab: f.dataset.tab, arg: f.dataset.arg }, location.origin);
    $("#frames").append(f); frames[x.cat] = f;
  } else f.contentWindow.postMessage(pesan, location.origin);
  f.dataset.tab = x.tab; f.dataset.arg = arg || "";
  Object.values(frames).forEach(y => y.classList.toggle("on", y === f));

  cur = { cat: x.cat, tab: x.tab };
  $("#judul").textContent = x.label;
  $("a.toko").href = /gloriam/.test(x.cat + x.tab) ? "https://gloriam.id" : "https://fucktherules.my.id";
  document.title = x.label + " | Admin FvcktheRules";
  const k = x.cat + "/" + x.tab;
  document.querySelectorAll("[data-k]").forEach(b => { b.classList.toggle("on", b.dataset.k === k); if (b.dataset.k === k) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  tombolMenu.classList.toggle("on", !CEPAT.some(c => c[0] === x.cat && c[1] === x.tab));
  aturGrup(x.grup.id, true);
  history.replaceState(null, "", "#" + k);
}
window.addEventListener("hashchange", () => {
  const [c, t, arg] = alamat();
  if (!$("#shell").hidden && (!cur || c !== cur.cat || t !== cur.tab || arg)) go(c, t, arg);
});
window.addEventListener("message", e => {
  if (e.origin !== location.origin || !e.data || e.data.fvck !== "angka") return;
  Object.assign(angka, e.data.isi); lencana();
});

renderNav();
