/* Panel Game di admin.fucktherules.my.id: bagian DINDING (grafiti) lalu STIKER di bawahnya.
   Bicara ke Worker fvck-wall (lihat game-config.js) dengan token Firebase admin (akun yang sama dengan panel lain). */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { getFirestore, doc, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { STORE } from "./kota-config.js";
import { WALL_API } from "./game-config.js";

const $ = s => document.querySelector(s), app = $("#app");
const named = (cfg, n) => getApps().find(a => a.name === n) || initializeApp(cfg, n);
const fbApp = named(STORE, "fvckAdminApp"), auth = getAuth(fbApp), db = getFirestore(fbApp);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = m => { const e = $("#kToast"); e.textContent = m; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 3200); };
const when = t => { const d = new Date(Number(t) < 1e12 ? Number(t) * 1000 : Number(t)); return isNaN(d) ? "" : d.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); };

const user = () => new Promise(ok => { const off = onAuthStateChanged(auth, u => { if (u) { off(); ok(u); } }); });
async function call(method, path, body) {
  const u = auth.currentUser || await user(), tok = await u.getIdToken();
  const r = await fetch(WALL_API + path, { method, headers: { Authorization: "Bearer " + tok, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || j.message || "Gagal " + r.status);
  return j;
}
const blobs = new Map();                                    // id -> object URL (gambar admin butuh token, jadi diambil lewat fetch)
async function imgUrl(id) {
  if (blobs.has(id)) return blobs.get(id);
  const tok = await (auth.currentUser || await user()).getIdToken();
  const r = await fetch(WALL_API + "/v1/admin/img/" + id, { headers: { Authorization: "Bearer " + tok } });
  if (!r.ok) throw new Error("gambar " + r.status);
  const u = URL.createObjectURL(await r.blob()); blobs.set(id, u); return u;
}
const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target; imgUrl(el.dataset.id).then(u => { el.innerHTML = `<img alt="" src="${u}">`; }).catch(() => { el.textContent = "gambar gagal"; }); }), { rootMargin: "200px" });

const SEC = {
  dinding: { zone: "game", kind: "graffiti", title: "Dinding", sub: "Grafiti di semua tembok outdoor game", status: "visible", pieces: [], more: false, loading: false },
  stiker: { zone: "game", kind: "sticker", title: "Stiker", sub: "Stiker game di papan kaca (Stiker Zone) dan 3 area stiker", status: "visible", pieces: [], more: false, loading: false },
  dindingkota: { zone: "kota", kind: "graffiti", title: "Dinding Kota", sub: "Grafiti di tembok-tembok city.fucktherules.my.id", status: "visible", pieces: [], more: false, loading: false },
  stikerkota: { zone: "kota", kind: "sticker", title: "Stiker Kota", sub: "Stiker di tiang stiker dan papan komunitas kota", status: "visible", pieces: [], more: false, loading: false },
};
const zc = { game: { visible: 0, pending: 0 }, kota: { visible: 0, pending: 0 } };   // jumlah per zona (Worker v40: ?zone=game|kota)
let counts = { visible: 0, pending: 0 }, settings = { approval: false, locked: false, autoPrune: true }, bans = [], fatal = "";

async function load(key, append) {
  const s = SEC[key]; if (s.loading) return; s.loading = true;
  try {
    const before = append && s.pieces.length ? s.pieces[s.pieces.length - 1].seq : "";
    const j = await call("GET", `/v1/admin/pieces?zone=${s.zone}&${s.kind ? "kind=" + s.kind : "wall=" + s.wall}&status=${s.status}&limit=40${before ? "&before=" + before : ""}`);
    s.pieces = append ? s.pieces.concat(j.pieces) : j.pieces; s.more = j.pieces.length >= 40;
    counts = j.counts || counts; if (j.counts) zc[s.zone] = j.counts; settings = j.settings || settings; fatal = "";
  } catch (e) { fatal = e.message; }
  s.loading = false; draw();
}
const reloadAll = () => Promise.all(Object.keys(SEC).map(k => load(k)));

async function sweep(btn) {                                 // manual: hitung dulu, hapus setelah dikonfirmasi
  btn.disabled = true; btn.textContent = "Memeriksa…";
  try {
    const c = await call("POST", "/v1/admin/sweep?dry=1");
    if (!c.dry) throw new Error("Worker versi lama. Deploy ulang dulu.");
    if (!c.removed) toast("Tidak ada yang tertimpa 100%");
    else if (confirm(`${c.removed} lapisan tertimpa 100%. Hapus permanen?`)) { const r = await call("POST", "/v1/admin/sweep"); toast(`${r.removed} lapisan dihapus`); }
  } catch (e) { toast(e.message); }
  await reloadAll(); draw();
}
async function act(fn, ok) { try { await fn(); toast(ok); await reloadAll(); } catch (e) { toast(e.message); } }
function card(p) {
  const by = p.by ? p.by.slice(0, 8) : "-", dims = `${Math.round(p.w)}×${Math.round(p.h)}`;
  return `<div class="g-card"><div class="g-img" data-id="${esc(p.id)}">…</div>
    <div class="g-meta"><b data-copy="${esc(p.id)}" title="Salin ID">${esc(p.id)}</b><br><span class="g-badge ${esc(p.status)}">${esc(p.status)}</span> ${esc(p.kind)}${String(p.wall || "").startsWith("k-") ? ` · ${esc(p.wall.slice(2))}` : p.wall ? ` · ${esc(p.wall)}` : ""}<br>${dims}${p.rot ? ` · ${Math.round(p.rot)}°` : ""} · ${Math.round((p.bytes || 0) / 1024)} KB<br>${esc(when(p.t))} · oleh ${esc(by)}</div>
    <div class="g-act">
      <button class="k-btn" data-del="${esc(p.id)}">Hapus</button>
      ${p.status === "pending" ? `<button class="k-btn ac" data-ok="${esc(p.id)}">Setujui</button>` : ""}
      ${p.by ? `<button class="k-btn" data-all="${esc(p.by)}" title="Hapus semua karya pembuat ini">Semua dari dia</button><button class="k-btn" data-ban="${esc(p.by)}">Blokir</button>` : ""}
    </div></div>`;
}
function section(key) {
  const s = SEC[key];
  return `<section class="g-sec" id="sec-${key}"><h2>${s.title}</h2><p class="k-muted">${s.sub}. Hapus satu per satu = hapus permanen (tanpa sisa data). ${settings.autoPrune !== false ? "Yang tertimpa 100% terhapus otomatis." : "Hapus otomatis sedang mati."}</p>
    <div class="k-bar"><select class="k-sel" data-st="${key}">${[["visible", "Tampil"], ["pending", "Menunggu persetujuan"]].map(([v, l]) => `<option value="${v}"${s.status === v ? " selected" : ""}>${l}</option>`).join("")}</select>
    <button class="k-btn" data-reload="${key}">Muat ulang</button><span class="k-muted">${s.pieces.length} ditampilkan</span></div>
    ${s.pieces.length ? `<div class="g-grid">${s.pieces.map(card).join("")}</div>` : `<p class="k-muted">${s.loading ? "Memuat…" : "Tidak ada karya pada filter ini."}</p>`}
    ${s.more ? `<p><button class="k-btn" data-more="${key}">Muat lebih banyak</button></p>` : ""}</section>`;
}
function draw() {
  const keepUrl = ($("#mUrl") || {}).value || "";
  app.innerHTML = (fatal ? `<div class="k-box"><p class="k-err">Tidak bisa menghubungi Worker dinding: ${esc(fatal)}</p><p class="k-muted">Pastikan Worker sudah dideploy dan alamatnya benar di game-config.js (${esc(WALL_API)}), serta email admin terdaftar di ADMIN_EMAILS.</p></div>` : "") +
    `<div class="k-box g-atur"><div class="k-bar"><b>Game:</b> ${zc.game.visible} tampil · ${zc.game.pending} menunggu</div><div class="k-bar"><b>Kota:</b> ${zc.kota.visible} tampil · ${zc.kota.pending} menunggu</div><p class="k-muted">Berlaku untuk semua dinding dan stiker, di game dan di kota.</p>
     <label class="g-sw"><input type="checkbox" data-set="approval" ${settings.approval ? "checked" : ""}><span>Wajib persetujuan admin sebelum tampil<small>Karya baru muncul di pilihan "Menunggu persetujuan" pada menu Dinding atau Stiker.</small></span></label>
     <label class="g-sw"><input type="checkbox" data-set="locked" ${settings.locked ? "checked" : ""}><span>Kunci dinding &amp; stiker<small>Pengunjung tidak bisa menambah karya baru.</small></span></label>
     <label class="g-sw"><input type="checkbox" data-set="autoPrune" ${settings.autoPrune !== false ? "checked" : ""}><span>Hapus otomatis yang tertimpa 100%<small>Karya yang sudah tertutup penuh dihapus permanen.</small></span></label>
     <div class="k-bar"><button class="k-btn" data-sweep="1">Hapus yang tertimpa 100% sekarang</button></div>
     <details><summary class="k-muted">Perangkat diblokir (${bans.length})</summary>${bans.map(b => `<div class="g-ban"><span>${esc(b.by)} ${esc(b.why || "")}</span><button class="k-btn" data-unban="${esc(b.by)}">Buka</button></div>`).join("") || '<p class="k-muted">Kosong.</p>'}</details></div>` +
    `<h2 class="g-grp">Game</h2>` + section("dinding") + section("stiker") + musikSection() +
    `<h2 class="g-grp" id="sec-kota">Kota</h2>` + section("dindingkota") + section("stikerkota");
  app.querySelectorAll(".g-img").forEach(e => io.observe(e));
  if (keepUrl && $("#mUrl")) $("#mUrl").value = keepUrl;
}
app.addEventListener("click", e => {
  const t = e.target.closest("[data-del],[data-ok],[data-all],[data-ban],[data-unban],[data-more],[data-reload],[data-copy],[data-sweep]"); if (!t) return; const d = t.dataset;
  if (d.copy) { navigator.clipboard && navigator.clipboard.writeText(d.copy); return toast("ID disalin: " + d.copy); }
  if (d.sweep) return sweep(t);
  if (d.more) return load(d.more, true);
  if (d.reload) return load(d.reload);
  if (d.del) return confirm("Hapus karya ini secara permanen? Tidak bisa dikembalikan.") && act(() => call("DELETE", "/v1/admin/pieces/" + d.del), "Dihapus");
  if (d.ok) return act(() => call("POST", `/v1/admin/pieces/${d.ok}/approve`), "Disetujui");
  if (d.all) return confirm("Hapus PERMANEN semua karya (grafiti dan stiker) dari pembuat ini? Tidak bisa dikembalikan.") && act(() => call("POST", `/v1/admin/authors/${d.all}/remove`), "Semua karya pembuat dihapus");
  if (d.ban) { const why = prompt("Alasan blokir (opsional):", ""); if (why === null) return; return act(async () => { await call("POST", `/v1/admin/authors/${d.ban}/ban?why=${encodeURIComponent(why)}`); await loadBans(); }, "Diblokir"); }
  if (d.unban) return act(async () => { await call("DELETE", `/v1/admin/authors/${d.unban}/ban`); await loadBans(); }, "Blokir dibuka");
});
app.addEventListener("change", e => {
  const t = e.target; if (t.dataset.st) { SEC[t.dataset.st].status = t.value; return load(t.dataset.st); }
  if (t.dataset.set) { const k = t.dataset.set; call("PUT", "/v1/admin/settings", { [k]: t.checked }).then(s => { settings = s; toast("Pengaturan disimpan"); draw(); }).catch(er => { toast(er.message); t.checked = !t.checked; }); }
});
async function loadBans() { try { bans = (await call("GET", "/v1/admin/bans")).bans || []; } catch (e) { /* abaikan */ } draw(); }

/* ---------- MUSIK: lagu latar game (YouTube). Disimpan di Firestore settings/musik { videoId, playing, volume }, dibaca game seketika.
   Posisi lagu disinkronkan oleh game (jam server mod durasi), jadi semua pemain mendengar menit yang sama. ---------- */
let music = null, musicTitle = "", musicReady = false;
const ytId = v => { v = String(v || "").trim(); const m = v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/) || v.match(/^([A-Za-z0-9_-]{11})$/); return m ? m[1] : ""; };
async function titleOf(id) { try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id)); return r.ok ? (await r.json()).title || "" : ""; } catch (e) { return ""; } }
const saveMusic = patch => setDoc(doc(db, "settings", "musik"), { ...patch, updatedAt: Date.now() }, { merge: true });
function musikSection() {
  const m = music || {}, id = m.videoId || "", vol = Math.max(0, Math.min(100, Number(m.volume ?? 60) || 0)), on = m.playing !== false && !!id;
  return `<section class="g-sec" id="sec-musik"><h2>Musik</h2><p class="k-muted">Lagu latar game dari YouTube. Berubah seketika di semua pemain tanpa reload. Semua pemain mendengar menit yang sama (lagu berputar terus seperti radio).</p>
    <div class="k-box">${musicReady ? `<div class="k-bar"><b>Sekarang:</b> ${id ? `${esc(musicTitle || id)} <span class="k-muted">(${esc(id)})</span>` : "belum ada lagu"} · <span class="g-badge ${on ? "" : "deleted"}">${on ? "diputar" : "dijeda"}</span></div>` : `<p class="k-muted">Memuat…</p>`}
      <div class="k-bar"><input class="k-in" id="mUrl" placeholder="Tempel link YouTube atau ID video" style="flex:1;min-width:200px"><button class="k-btn ac" data-m="set">Pasang lagu</button></div>
      <div class="k-bar"><button class="k-btn" data-m="toggle" ${id ? "" : "disabled"}>${on ? "Jeda untuk semua pemain" : "Putar untuk semua pemain"}</button>
        <label class="g-sw" style="margin:0">Volume <input type="range" min="0" max="100" value="${vol}" data-m="vol" style="width:160px"> <span id="mVol">${vol}</span></label></div>
      <p class="k-muted">Catatan: video yang melarang diputar di luar YouTube tidak akan terdengar di game. Siaran langsung (live) tidak bisa disinkronkan.</p></div></section>`;
}
async function musikWatch() {
  onSnapshot(doc(db, "settings", "musik"), async s => {
    music = s.exists() ? s.data() : null; musicReady = true;
    const id = music && music.videoId; musicTitle = id ? await titleOf(id) : ""; draw();
  }, e => { musicReady = true; toast("Musik: " + e.message); draw(); });
}
app.addEventListener("click", e => {
  const t = e.target.closest("[data-m]"); if (!t || t.dataset.m === "vol") return;
  if (t.dataset.m === "set") { const id = ytId(($("#mUrl") || {}).value); if (!id) return toast("Link / ID YouTube tidak valid"); return saveMusic({ videoId: id, playing: true, volume: Number((music || {}).volume ?? 60) }).then(() => toast("Lagu dipasang")).catch(er => toast(er.message)); }
  if (t.dataset.m === "toggle") { const on = !(music && music.playing !== false); return saveMusic({ playing: on }).then(() => toast(on ? "Musik diputar" : "Musik dijeda")).catch(er => toast(er.message)); }
});
app.addEventListener("input", e => { if (e.target.dataset && e.target.dataset.m === "vol") { const o = $("#mVol"); if (o) o.textContent = e.target.value; } });
app.addEventListener("change", e => { if (e.target.dataset && e.target.dataset.m === "vol") saveMusic({ volume: Number(e.target.value) }).then(() => toast("Volume disimpan")).catch(er => toast(er.message)); });
/* Tiap menu menampilkan bagiannya saja (disaring lewat game-admin.css), jadi tidak perlu menggulung jauh. */
window.gameTab = t => { window.__gameTab = t; document.documentElement.dataset.g = t; scrollTo(0, 0); };
window.gameTab("dinding");
draw(); reloadAll().then(loadBans); musikWatch();

/* ---------- MULTIPLAYER: matikan / nyalakan grafiti live ---------- */
const MP = "https://multiplayer.bolasepak.workers.dev/live";
const mpBox = document.createElement("div"); mpBox.className = "k-box g-live";
mpBox.innerHTML = `<div class="k-bar"><b>Grafiti live:</b> <span data-s>…</span><button class="k-btn" data-on="1">Nyalakan</button><button class="k-btn" data-on="0">Matikan</button></div>`;
app.before(mpBox);
const mpShow = on => { mpBox.querySelector("[data-s]").textContent = on ? "menyala" : "mati"; };
fetch(MP).then(r => r.json()).then(j => mpShow(j.on)).catch(() => {});
mpBox.addEventListener("click", async e => {
  const b = e.target.closest("[data-on]"); if (!b) return;
  const key = localStorage.getItem("fvck.mpkey") || (prompt("Kata sandi multiplayer (ADMIN_KEY):") || "").trim();
  if (!key) return;
  try {
    const r = await fetch(MP, { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ on: b.dataset.on === "1" }) });
    if (r.status === 401) { localStorage.removeItem("fvck.mpkey"); return toast("Kata sandi salah"); }
    if (!r.ok) throw new Error("Gagal " + r.status);
    localStorage.setItem("fvck.mpkey", key); mpShow((await r.json()).on); toast("Disimpan");
  } catch (er) { toast(er.message); }
});
