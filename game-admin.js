/* Panel Game di admin.fucktherules.my.id: bagian DINDING (grafiti) lalu STIKER di bawahnya.
   Bicara ke Worker fvck-wall (lihat game-config.js) dengan token Firebase admin (akun yang sama dengan panel lain). */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { STORE } from "./kota-config.js";
import { WALL_API } from "./game-config.js";
import { getFirestore, doc as fsDoc, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

const $ = s => document.querySelector(s), app = $("#app");
const named = (cfg, n) => getApps().find(a => a.name === n) || initializeApp(cfg, n);
const adminApp = named(STORE, "fvckAdminApp"), auth = getAuth(adminApp), fdb = getFirestore(adminApp);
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
  dinding: { kind: "graffiti", title: "Dinding", sub: "Grafiti di semua tembok outdoor", status: "visible", pieces: [], more: false, loading: false },
  stiker: { kind: "sticker", title: "Stiker", sub: "Stiker di papan kaca (Stiker Zone) dan 3 area stiker", status: "visible", pieces: [], more: false, loading: false },
};
let counts = { visible: 0, pending: 0, deleted: 0 }, settings = { approval: false, locked: false }, bans = [], fatal = "";

async function load(key, append) {
  const s = SEC[key]; if (s.loading) return; s.loading = true;
  try {
    const before = append && s.pieces.length ? s.pieces[s.pieces.length - 1].seq : "";
    const j = await call("GET", `/v1/admin/pieces?${s.kind ? "kind=" + s.kind : "wall=" + s.wall}&status=${s.status}&limit=40${before ? "&before=" + before : ""}`);
    s.pieces = append ? s.pieces.concat(j.pieces) : j.pieces; s.more = j.pieces.length >= 40;
    counts = j.counts || counts; settings = j.settings || settings; fatal = "";
  } catch (e) { fatal = e.message; }
  s.loading = false; draw();
}
const reloadAll = () => Promise.all(Object.keys(SEC).map(k => load(k)));

async function act(fn, ok) { try { await fn(); toast(ok); await reloadAll(); } catch (e) { toast(e.message); } }
function card(p) {
  const by = p.by ? p.by.slice(0, 8) : "-", dims = `${Math.round(p.w)}×${Math.round(p.h)}`;
  return `<div class="g-card"><div class="g-img" data-id="${esc(p.id)}">…</div>
    <div class="g-meta"><b data-copy="${esc(p.id)}" title="Salin ID">${esc(p.id)}</b><br><span class="g-badge ${esc(p.status)}">${esc(p.status)}</span> ${esc(p.kind)}<br>${dims}${p.rot ? ` · ${Math.round(p.rot)}°` : ""} · ${Math.round((p.bytes || 0) / 1024)} KB<br>${esc(when(p.t))} · oleh ${esc(by)}</div>
    <div class="g-act">
      ${p.status !== "deleted" ? `<button class="k-btn" data-del="${esc(p.id)}">Hapus</button>` : ""}
      ${p.status === "pending" ? `<button class="k-btn ac" data-ok="${esc(p.id)}">Setujui</button>` : ""}
      ${p.by ? `<button class="k-btn" data-all="${esc(p.by)}" title="Hapus semua karya pembuat ini">Semua dari dia</button><button class="k-btn" data-ban="${esc(p.by)}">Blokir</button>` : ""}
    </div></div>`;
}
function section(key) {
  const s = SEC[key];
  return `<section class="g-sec" id="sec-${key}"><h2>${s.title}</h2><p class="k-muted">${s.sub}. Hapus satu per satu; lapisan di bawahnya muncul kembali.</p>
    <div class="k-bar"><select class="k-sel" data-st="${key}">${[["visible", "Tampil"], ["pending", "Menunggu persetujuan"], ["deleted", "Dihapus"]].map(([v, l]) => `<option value="${v}"${s.status === v ? " selected" : ""}>${l}</option>`).join("")}</select>
    <button class="k-btn" data-reload="${key}">Muat ulang</button><span class="k-muted">${s.pieces.length} ditampilkan</span></div>
    ${s.pieces.length ? `<div class="g-grid">${s.pieces.map(card).join("")}</div>` : `<p class="k-muted">${s.loading ? "Memuat…" : "Tidak ada karya pada filter ini."}</p>`}
    ${s.more ? `<p><button class="k-btn" data-more="${key}">Muat lebih banyak</button></p>` : ""}</section>`;
}

/* ---------- Musik: settings/musik { videoId, playing, volume } dibaca live oleh game ---------- */
let mus = { videoId: "", playing: true, volume: 60 };
const ytId = v => { v = String(v || "").trim(); if (/^[\w-]{11}$/.test(v)) return v; const m = v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/); return m ? m[1] : ""; };
function musicSection() {
  return `<section class="g-sec" id="sec-musik"><h2>Musik</h2><p class="k-muted">Musik latar game dari YouTube. Perubahan langsung terdengar di game tanpa reload (setelah pemain menekan PLAY).</p>
    <div class="k-box"><div class="k-bar"><input class="k-in" id="musUrl" placeholder="Tempel link atau ID video YouTube" value="${mus.videoId ? "https://youtu.be/" + esc(mus.videoId) : ""}" style="flex:1;min-width:200px"><button class="k-btn ac" data-musave>Simpan lagu</button></div>
    <label class="g-sw"><input type="checkbox" data-musplay ${mus.playing ? "checked" : ""}> Putar musik di game</label>
    <label class="g-sw">Volume <input type="range" id="musVol" min="0" max="100" step="5" value="${mus.volume}"> <span id="musVolN">${mus.volume}</span></label>
    ${mus.videoId ? `<div style="max-width:320px;aspect-ratio:16/9;margin-top:8px;border:2px solid var(--ink);border-radius:12px;overflow:hidden"><iframe src="https://www.youtube.com/embed/${esc(mus.videoId)}" style="width:100%;height:100%;border:0" allow="encrypted-media" title="Pratinjau"></iframe></div><p class="k-muted">Kalau pratinjau bilang video tidak tersedia, video itu melarang disematkan (umumnya lagu label besar/VEVO) dan tidak akan bunyi di game. Pilih video lain.</p>` : `<p class="k-muted">Belum ada lagu.</p>`}</div></section>`;
}
const saveMus = patch => setDoc(fsDoc(fdb, "settings", "musik"), { ...mus, ...patch, updatedAt: new Date().toISOString() }).then(() => toast("Musik disimpan")).catch(e => toast(e.code === "permission-denied" ? "Ditolak rules Firestore: izinkan admin menulis settings/musik" : e.message));
onSnapshot(fsDoc(fdb, "settings", "musik"), d => { if (document.activeElement && document.activeElement.id === "musVol") return; mus = { videoId: "", playing: true, volume: 60, ...(d.exists() ? d.data() : {}) }; draw(); }, () => { });
app.addEventListener("click", e => { if (!e.target.closest("[data-musave]")) return; const id = ytId($("#musUrl").value); if (!id) return toast("Link YouTube tidak dikenali"); saveMus({ videoId: id }); });
app.addEventListener("change", e => { const t = e.target; if (t.dataset.musplay !== undefined) saveMus({ playing: t.checked }); if (t.id === "musVol") saveMus({ volume: Number(t.value) }); });
app.addEventListener("input", e => { if (e.target.id === "musVol") $("#musVolN").textContent = e.target.value; });
function draw() {
  app.innerHTML = (fatal ? `<div class="k-box"><p class="k-err">Tidak bisa menghubungi Worker dinding: ${esc(fatal)}</p><p class="k-muted">Pastikan Worker sudah dideploy dan alamatnya benar di game-config.js (${esc(WALL_API)}), serta email admin terdaftar di ADMIN_EMAILS.</p></div>` : "") +
    `<div class="k-box"><div class="k-bar"><b>Ringkasan:</b> ${counts.visible} tampil · ${counts.pending} menunggu · ${counts.deleted} dihapus</div>
     <label class="g-sw"><input type="checkbox" data-set="approval" ${settings.approval ? "checked" : ""}> Wajib persetujuan admin sebelum tampil</label>
     <label class="g-sw"><input type="checkbox" data-set="locked" ${settings.locked ? "checked" : ""}> Kunci dinding &amp; stiker (tidak bisa menambah)</label>
     <details><summary class="k-muted">Perangkat diblokir (${bans.length})</summary>${bans.map(b => `<div class="g-ban"><span>${esc(b.by)} ${esc(b.why || "")}</span><button class="k-btn" data-unban="${esc(b.by)}">Buka</button></div>`).join("") || '<p class="k-muted">Kosong.</p>'}</details></div>` +
    section("dinding") + section("stiker") + musicSection();
  app.querySelectorAll(".g-img").forEach(e => io.observe(e));
}
app.addEventListener("click", e => {
  const t = e.target.closest("[data-del],[data-ok],[data-all],[data-ban],[data-unban],[data-more],[data-reload],[data-copy]"); if (!t) return; const d = t.dataset;
  if (d.copy) { navigator.clipboard && navigator.clipboard.writeText(d.copy); return toast("ID disalin: " + d.copy); }
  if (d.more) return load(d.more, true);
  if (d.reload) return load(d.reload);
  if (d.del) return confirm("Hapus karya ini dari dinding?") && act(() => call("DELETE", "/v1/admin/pieces/" + d.del), "Dihapus");
  if (d.ok) return act(() => call("POST", `/v1/admin/pieces/${d.ok}/approve`), "Disetujui");
  if (d.all) return confirm("Hapus SEMUA karya (grafiti dan stiker) dari pembuat ini?") && act(() => call("POST", `/v1/admin/authors/${d.all}/remove`), "Semua karya pembuat dihapus");
  if (d.ban) { const why = prompt("Alasan blokir (opsional):", ""); if (why === null) return; return act(async () => { await call("POST", `/v1/admin/authors/${d.ban}/ban?why=${encodeURIComponent(why)}`); await loadBans(); }, "Diblokir"); }
  if (d.unban) return act(async () => { await call("DELETE", `/v1/admin/authors/${d.unban}/ban`); await loadBans(); }, "Blokir dibuka");
});
app.addEventListener("change", e => {
  const t = e.target; if (t.dataset.st) { SEC[t.dataset.st].status = t.value; return load(t.dataset.st); }
  if (t.dataset.set) { const k = t.dataset.set; call("PUT", "/v1/admin/settings", { [k]: t.checked }).then(s => { settings = s; toast("Pengaturan disimpan"); draw(); }).catch(er => { toast(er.message); t.checked = !t.checked; }); }
});
async function loadBans() { try { bans = (await call("GET", "/v1/admin/bans")).bans || []; } catch (e) { /* abaikan */ } draw(); }
window.gameTab = t => { window.__gameTab = t; const el = document.getElementById("sec-" + t); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
window.__gameTab = "dinding";
draw(); reloadAll().then(loadBans);
