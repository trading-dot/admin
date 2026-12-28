import { db, F } from "./jurnal-firebase.js";
import {
  mountChrome, onAuth, getUser, openAuth, esc, fmtDate, fmtDateTime, nameOf, catLabel, CATS, md, coverHTML, tagHTML, safeUrl, $, $$,
} from "./jurnal-common.js";

mountChrome({ active: "admin" });
const root = $("#adminRoot");
let tab = "overview";
let articles = [];
let posts = [];

const TABS = [["overview", "Ringkasan"], ["review", "Cek Tulisan AI"], ["articles", "Artikel"], ["discussion", "Diskusi"], ["settings", "Pengaturan"]];
const POLICY_KEYS = [
  ["football", "Football (sepak bola)", "Transfer, liga, Liga Champions, dan tim nasional."],
  ["culture", "Culture (budaya)", "Budaya suporter, jersey, dan streetwear."],
  ["world", "World (dunia)", "Berita dunia umum."],
  ["indonesia", "Indonesia", "Kabar terkini di luar politik."],
  ["politics", "Politik Indonesia", "Biarkan mati. Berita politik sebaiknya kamu baca dulu sebelum tayang."],
];
/* Hanya teks yang tampil; nilai status di database tetap bahasa Inggris */
const STATUS = { published: "Tayang", draft: "Draf", rejected: "Ditolak", hidden: "Disembunyikan" };
const st = (s) => esc(STATUS[s] || s);

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 2200);
}

/* ---------- gate ---------- */
onAuth((u, adm) => {
  if (!u) {
    root.innerHTML = `<h1>Admin</h1><div class="notice">Login dulu dengan akun admin.</div><p><button class="btn bib" id="gateLogin">Login</button></p>`;
    $("#gateLogin").addEventListener("click", () => openAuth("signin"));
    return;
  }
  if (!adm) {
    root.innerHTML = `<h1>Admin</h1><div class="notice bad"><strong>Akun ini bukan admin.</strong><br>Supaya jadi admin, buka Firebase Console → Firestore → buat koleksi <code>admins</code> → tambah dokumen dengan ID berupa UID ini (isinya boleh kosong):<br><br><code>${esc(u.uid)}</code></div>`;
    return;
  }
  shell();
  go(tab);
});

function shell() {
  root.innerHTML = `<h1>Admin</h1>
  <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${l}${k === "review" ? '<span class="count" id="draftCount" hidden></span>' : ""}</button>`).join("")}</div>
  <div id="panel"></div>`;
  $$("[data-tab]").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));
  $("#panel").addEventListener("click", onPanelClick);
}

async function go(name) {
  tab = name;
  $$("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  const p = $("#panel");
  p.innerHTML = `<div class="loading">Memuat…</div>`;
  try {
    if (name === "overview") await renderOverview(p);
    else if (name === "review") { await loadArticles(); renderReview(p); }
    else if (name === "articles") { await loadArticles(); renderArticles(p); }
    else if (name === "discussion") { await loadPosts(); renderDiscussion(p); }
    else if (name === "settings") await renderSettings(p);
  } catch (e) { console.error(e); p.innerHTML = `<div class="notice bad" role="alert">Halaman ini gagal dimuat: ${esc(e.code || e.message)}</div>`; }
}

/* ---------- data ---------- */
async function loadArticles() {
  const s = await F.getDocs(F.query(F.collection(db, "articles"), F.orderBy("createdAt", "desc"), F.limit(150)));
  articles = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const n = articles.filter((a) => a.status === "draft").length;
  const c = $("#draftCount"); if (c) { c.textContent = n; c.hidden = !n; }
}
async function loadPosts() {
  const s = await F.getDocs(F.query(F.collection(db, "posts"), F.orderBy("createdAt", "desc"), F.limit(50)));
  posts = s.docs.map((d) => ({ id: d.id, ...d.data() }));
}
const cnt = (q) => F.getCountFromServer(q).then((s) => s.data().count);

/* ---------- overview ---------- */
async function renderOverview(p) {
  const A = F.collection(db, "articles");
  const [pub, dr, users, ps] = await Promise.all([
    cnt(F.query(A, F.where("status", "==", "published"))),
    cnt(F.query(A, F.where("status", "==", "draft"))),
    cnt(F.collection(db, "users")),
    cnt(F.collection(db, "posts")),
  ]);
  const u = await F.getDocs(F.query(F.collection(db, "users"), F.orderBy("createdAt", "desc"), F.limit(10)));
  const c = $("#draftCount"); if (c) { c.textContent = dr; c.hidden = !dr; }
  p.innerHTML = `<div class="tiles">
    <div class="tile"><b>${pub}</b><span>Artikel tayang</span></div>
    <div class="tile"><b>${dr}</b><span>Draf menunggu dicek</span></div>
    <div class="tile"><b>${users}</b><span>Anggota terdaftar</span></div>
    <div class="tile"><b>${ps}</b><span>Kiriman diskusi</span></div></div>
    ${dr ? `<p><button class="btn bib" data-go="review">Cek ${dr} draf</button></p>` : ""}
    <h2 class="sj">Anggota terbaru</h2>
    <table class="tbl"><thead><tr><th>Nama</th><th>Email</th><th>Bergabung</th></tr></thead><tbody>
    ${u.docs.map((d) => { const x = d.data(); return `<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${fmtDate(x.createdAt)}</td></tr>`; }).join("") || '<tr><td colspan="3">Belum ada anggota.</td></tr>'}
    </tbody></table>`;
}

/* ---------- AI review ---------- */
function articleRow(a, acts) {
  return `<div class="arow" data-id="${esc(a.id)}"><div>
    <div class="meta">${tagHTML(a)}<span>${st(a.status)}</span><time>${fmtDateTime(a.createdAt)}</time>${(a.sources || []).length ? `<span>${a.sources.length} sumber</span>` : "<span>tanpa sumber</span>"}</div>
    <h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p></div><div class="acts">${acts}</div></div>`;
}
function renderReview(p) {
  const drafts = articles.filter((a) => a.status === "draft");
  p.innerHTML = `<div class="toolbar"><p style="margin:0;color:var(--muted)">Tulisan AI yang menunggu kamu. Baca sumbernya dulu sebelum ditayangkan.</p></div>` +
    (drafts.length ? drafts.map((a) => articleRow(a,
      `<button class="btn ghost sm" data-act="preview">Lihat</button><button class="btn ghost sm" data-act="edit">Edit</button><button class="btn bib sm" data-act="publish">Tayangkan</button><button class="btn danger sm" data-act="reject">Tolak</button>`)).join("")
      : `<div class="empty"><strong>Tidak ada yang perlu dicek</strong>Draf baru muncul di sini setiap AI selesai riset.</div>`);
}

/* ---------- all articles ---------- */
let filter = "all";
function renderArticles(p) {
  const list = articles.filter((a) => filter === "all" || a.status === filter);
  p.innerHTML = `<div class="toolbar"><select id="artFilter" aria-label="Saring menurut status">
    ${["all", "published", "draft", "rejected"].map((s) => `<option value="${s}"${s === filter ? " selected" : ""}>${s === "all" ? "Semua artikel" : st(s)}</option>`).join("")}</select>
    <button class="btn bib" data-act="new">Tulis artikel</button></div>` +
    (list.length ? list.map((a) => articleRow(a,
      `<button class="btn ghost sm" data-act="preview">Lihat</button><button class="btn ghost sm" data-act="edit">Edit</button>` +
      (a.status === "published" ? `<button class="btn ghost sm" data-act="unpublish">Tarik ke draf</button>` : `<button class="btn bib sm" data-act="publish">Tayangkan</button>`) +
      `<button class="btn danger sm" data-act="remove">Hapus</button>`)).join("") : `<div class="empty"><strong>Belum ada artikel di sini</strong>Tulis sendiri, atau tunggu AI riset lagi.</div>`);
  $("#artFilter").addEventListener("change", (e) => { filter = e.target.value; renderArticles(p); });
}

/* ---------- discussion ---------- */
function renderDiscussion(p) {
  p.innerHTML = `<h2 class="sj" style="margin-top:0">Tulis kiriman baru</h2>
  <form id="postForm" novalidate style="max-width:720px;margin-bottom:26px">
    <label class="f">Judul (boleh kosong)<input id="pLabel" maxlength="80" placeholder="Kabar 25 September"></label>
    <label class="f">Isi<textarea id="pContent" maxlength="1500" placeholder="Rilisan baru segera datang. Gimana menurutmu desainnya?"></textarea></label>
    <label class="f">Link gambar (boleh kosong)<input id="pImage" type="url" placeholder="https://fucktherules.my.id/images/…"></label>
    <p class="err" id="pErr" role="alert"></p><button class="btn bib" type="submit">Kirim</button></form>
  <h2 class="sj">Semua kiriman</h2>` +
    (posts.length ? posts.map((x) => `<div class="arow" data-id="${esc(x.id)}"><div>
      <div class="meta"><span>${st(x.status)}</span>${x.pinned ? '<span class="tag">Disematkan</span>' : ""}<time>${fmtDateTime(x.createdAt)}</time></div>
      <h3>${esc(x.label || "Kiriman")}</h3><p>${esc((x.content || "").slice(0, 200))}</p></div>
      <div class="acts"><button class="btn ghost sm" data-act="pin">${x.pinned ? "Lepas sematan" : "Sematkan"}</button>
      <button class="btn ghost sm" data-act="hide">${x.status === "published" ? "Sembunyikan" : "Tampilkan"}</button>
      <button class="btn danger sm" data-act="delpost">Hapus</button></div></div>`).join("")
      : `<div class="empty"><strong>Belum ada kiriman</strong>Tulis yang pertama di atas.</div>`) +
    `<p style="color:var(--muted);font-size:.95rem;margin-top:16px">Balasan pelanggan dihapus satu per satu di halaman Diskusi yang publik. Kalau login sebagai admin, tombol hapus muncul di setiap balasan.</p>`;
  $("#postForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = $("#pContent").value.trim(), image = safeUrl($("#pImage").value.trim());
    if (!content) return ($("#pErr").textContent = "Isi dulu pesannya.");
    try {
      await F.addDoc(F.collection(db, "posts"), { label: $("#pLabel").value.trim(), content, image, author: "FvcktheRules", status: "published", pinned: false, createdAt: F.serverTimestamp() });
      toast("Kiriman tayang"); go("discussion");
    } catch (err) { $("#pErr").textContent = "Gagal mengirim: " + (err.code || err.message); }
  });
}

/* ---------- settings ---------- */
const RET = { days: 30, min: 7, max: 365 }; // same limits as ai-agent/retention.mjs in the jurnal repo
const readDays = (v) => { const n = Number(v); return Number.isInteger(n) && n >= RET.min && n <= RET.max ? n : 0; };
const oldCount = (d) => cnt(F.query(F.collection(db, "articles"), F.where("createdAt", "<", new Date(Date.now() - d * 864e5))));

async function renderSettings(p) {
  let s = {};
  try { const d = await F.getDoc(F.doc(db, "settings", "news")); if (d.exists()) s = d.data(); } catch {}
  const auto = { football: true, culture: true, world: false, indonesia: false, politics: false, ...(s.autoPublish || {}) };
  const on = s.agentEnabled !== false;
  const wasOn = s.autoDelete === true, days = readDays(s.retentionDays) || RET.days;
  let saved = wasOn ? days : Infinity; // the limit that is active now
  p.innerHTML = `<p style="max-width:60ch;margin-top:0">AI membaca pengaturan ini setiap kali riset. Topik yang tidak dicentang masuk dulu ke <b>Cek Tulisan AI</b> sebagai draf.</p>
  <label class="check" style="border-top:0"><input type="checkbox" id="agentOn"${on ? " checked" : ""}><span><b>Riset AI jalan</b>Hapus centang untuk menghentikan semua jadwal riset sementara.</span></label>
  ${POLICY_KEYS.map(([k, l, d]) => `<label class="check"><input type="checkbox" data-auto="${k}"${auto[k] ? " checked" : ""}><span><b>Langsung tayang: ${esc(l)}</b>${esc(d)}</span></label>`).join("")}
  <h2 class="sj">Hapus berita lama</h2>
  <label class="check" style="border-top:0"><input type="checkbox" id="autoDel"${wasOn ? " checked" : ""}><span><b>Hapus otomatis</b>Berita buatan AI yang lebih tua dari batas di bawah dihapus selamanya setiap jadwal riset selesai (06:00 dan 15:00 WIB). Artikel yang kamu tulis sendiri, kiriman diskusi, dan 12 berita terbaru tidak ikut dihapus.</span></label>
  <label class="f" style="max-width:260px">Hapus setelah berapa hari<input id="retDays" type="number" inputmode="numeric" min="${RET.min}" max="${RET.max}" step="1" value="${days}"></label>
  <p id="retInfo" role="status" style="max-width:60ch;margin:-4px 0 18px;color:var(--muted)"></p>
  <p><button class="btn bib" id="saveSettings">Simpan pengaturan</button></p>`;
  const info = $("#retInfo"), input = $("#retDays");
  let turn = 0;
  const preview = async () => {
    const d = readDays(input.value), me = ++turn;
    if (!d) return (info.textContent = `Isi angka ${RET.min} sampai ${RET.max} hari.`);
    info.textContent = "Menghitung…";
    try { const n = await oldCount(d); if (me === turn) info.textContent = n ? `Sekarang ada ${n} berita yang lebih tua dari ${d} hari.` : `Belum ada berita yang lebih tua dari ${d} hari.`; }
    catch { if (me === turn) info.textContent = ""; }
  };
  input.addEventListener("input", preview); preview();
  $("#saveSettings").addEventListener("click", async () => {
    const autoDelete = $("#autoDel").checked, retentionDays = readDays(input.value);
    if (!retentionDays) { toast(`Batas hari harus ${RET.min} sampai ${RET.max}`); return input.focus(); }
    if (autoDelete && retentionDays < saved) {
      let n; try { n = await oldCount(retentionDays); } catch { return toast("Jumlah berita lama gagal dihitung, belum disimpan"); }
      if (n && !confirm(`Paling banyak ${n} berita yang lebih tua dari ${retentionDays} hari akan dihapus selamanya pada jadwal berikutnya. Lanjut?`)) return;
    }
    const autoPublish = {}; $$("[data-auto]").forEach((c) => (autoPublish[c.dataset.auto] = c.checked));
    try { await F.setDoc(F.doc(db, "settings", "news"), { agentEnabled: $("#agentOn").checked, autoPublish, autoDelete, retentionDays, updatedAt: F.serverTimestamp() }, { merge: true }); saved = autoDelete ? retentionDays : Infinity; toast("Pengaturan tersimpan"); }
    catch (e) { toast("Pengaturan gagal disimpan"); }
  });
}

/* ---------- actions ---------- */
async function onPanelClick(e) {
  const g = e.target.closest("[data-go]"); if (g) return go(g.dataset.go);
  const btn = e.target.closest("[data-act]"); if (!btn) return;
  const act = btn.dataset.act;
  if (act === "new") return openEditor(null);
  const row = btn.closest(".arow"); const id = row?.dataset.id;
  const a = articles.find((x) => x.id === id);
  try {
    if (act === "preview") return openPreview(a);
    if (act === "edit") return openEditor(a);
    if (act === "publish") { await publish(a); toast("Artikel tayang"); return go(tab); }
    if (act === "reject") { await F.updateDoc(F.doc(db, "articles", id), { status: "rejected", updatedAt: F.serverTimestamp() }); toast("Artikel ditolak"); return go(tab); }
    if (act === "unpublish") { await F.updateDoc(F.doc(db, "articles", id), { status: "draft", updatedAt: F.serverTimestamp() }); toast("Dikembalikan ke draf"); return go(tab); }
    if (act === "remove") { if (confirm("Hapus artikel ini selamanya?")) { await F.deleteDoc(F.doc(db, "articles", id)); toast("Artikel dihapus"); go(tab); } return; }
    const post = posts.find((x) => x.id === id);
    if (act === "pin") { await F.updateDoc(F.doc(db, "posts", id), { pinned: !post.pinned }); return go("discussion"); }
    if (act === "hide") { await F.updateDoc(F.doc(db, "posts", id), { status: post.status === "published" ? "hidden" : "published" }); return go("discussion"); }
    if (act === "delpost") {
      if (!confirm("Hapus kiriman ini beserta semua balasannya?")) return;
      for (const sub of ["replies", "reactions"]) {
        const s = await F.getDocs(F.collection(db, "posts", id, sub));
        await Promise.all(s.docs.map((d) => F.deleteDoc(d.ref)));
      }
      await F.deleteDoc(F.doc(db, "posts", id)); toast("Kiriman dihapus"); return go("discussion");
    }
  } catch (err) { console.error(err); toast("Gagal: " + (err.code || "error")); }
}

function publish(a) {
  const data = { status: "published", reviewed: true, updatedAt: F.serverTimestamp() };
  if (!a.publishedAt) data.publishedAt = F.serverTimestamp();
  return F.updateDoc(F.doc(db, "articles", a.id), data);
}

/* ---------- dialogs ---------- */
function dialog(html, wide) {
  const d = document.createElement("dialog"); if (wide) d.className = "wide";
  d.innerHTML = `<div class="dlg">${html}</div>`;
  document.body.append(d); d.addEventListener("close", () => d.remove()); d.showModal(); return d;
}

function openPreview(a) {
  const d = dialog(`<div class="dlg-head"><h2>Lihat artikel</h2><button class="btn ghost sm" data-close>Tutup</button></div>
    <div class="meta">${tagHTML(a)}</div><h2 style="font-size:2.8rem;margin:10px 0">${esc(a.title)}</h2>
    <p class="stand">${esc(a.summary)}</p>${coverHTML(a)}<div class="prose" style="margin-top:16px">${md(a.content)}</div>
    <h3 style="font:800 1.6rem var(--head);margin-top:20px">Sumber</h3><ul>${(a.sources || []).map(safeUrl).filter(Boolean).map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></li>`).join("") || "<li>Tidak ada</li>"}</ul>`, true);
  $("[data-close]", d).addEventListener("click", () => d.close());
}

function openEditor(a) {
  const isNew = !a;
  const x = a || { title: "", category: "football", summary: "", content: "", image: "", sources: [], author: nameOf(getUser()) };
  const d = dialog(`<div class="dlg-head"><h2>${isNew ? "Tulis artikel" : "Edit artikel"}</h2><button class="btn ghost sm" data-close>Tutup</button></div>
    <form id="edForm" novalidate>
    <label class="f">Judul<input id="eTitle" maxlength="140" value="${esc(x.title)}"></label>
    <div class="grid2"><label class="f">Kategori<select id="eCat">${CATS.map(([k, l]) => `<option value="${k}"${x.category === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="f">Nama penulis<input id="eAuthor" maxlength="60" value="${esc(x.author || "")}"></label></div>
    <label class="f">Ringkasan (tampil di halaman depan)<textarea id="eSum" maxlength="300" style="min-height:70px">${esc(x.summary)}</textarea></label>
    <label class="f">Isi (## untuk subjudul, - untuk daftar, **tebal**)<textarea id="eBody" style="min-height:260px">${esc(x.content)}</textarea></label>
    <label class="f">Link gambar (boleh kosong)<input id="eImg" type="url" value="${esc(x.image || "")}" placeholder="https://…"></label>
    <label class="f">Sumber (satu link per baris)<textarea id="eSrc" style="min-height:80px">${esc((x.sources || []).join("\n"))}</textarea></label>
    <p class="err" id="eErr" role="alert"></p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" type="button" data-save="draft">Simpan draf</button><button class="btn bib" type="button" data-save="publish">Simpan dan tayangkan</button></div></form>`, true);
  $("[data-close]", d).addEventListener("click", () => d.close());
  $$("[data-save]", d).forEach((b) => b.addEventListener("click", async () => {
    const title = $("#eTitle").value.trim(), content = $("#eBody").value.trim();
    if (!title || !content) return ($("#eErr").textContent = "Judul dan isi wajib diisi.");
    const data = {
      title, category: $("#eCat").value, author: $("#eAuthor").value.trim() || "FvcktheRules", summary: $("#eSum").value.trim(),
      content, image: safeUrl($("#eImg").value.trim()), sources: $("#eSrc").value.split("\n").map((s) => safeUrl(s.trim())).filter(Boolean),
      updatedAt: F.serverTimestamp(),
    };
    const pub = b.dataset.save === "publish";
    b.disabled = true;
    try {
      if (isNew) {
        await F.addDoc(F.collection(db, "articles"), { ...data, status: pub ? "published" : "draft", source: "admin", generatedBy: "Admin", reviewed: true, createdAt: F.serverTimestamp(), publishedAt: pub ? F.serverTimestamp() : null });
      } else {
        if (pub) { data.status = "published"; data.reviewed = true; if (!a.publishedAt) data.publishedAt = F.serverTimestamp(); }
        await F.updateDoc(F.doc(db, "articles", a.id), data);
      }
      d.close(); toast(pub ? "Artikel tayang" : "Draf tersimpan"); go(tab);
    } catch (err) { $("#eErr").textContent = "Gagal menyimpan: " + (err.code || err.message); b.disabled = false; }
  }));
}
