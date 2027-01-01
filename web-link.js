// Bio Instagram > Halaman Link: isi halaman gloriam.id/lineup (link di bio Instagram), cara kerjanya seperti Linktree.
// Data: settings/halamanLink (lihat web-firebase.js). Pratinjau = halaman aslinya di dalam iframe, isinya dikirim dari sini selagi diketik.
import { listenHalamanLink, saveHalamanLink, uploadGambar } from './web-firebase.js?v=20261236';
import { BAWAAN, alamatProduk, rapikanUrl, lengkapi, periksa } from './web-link-data.js?v=1';

const $ = id => document.getElementById(id);
const SITUS = 'https://gloriam.id';
const BAGIAN = { link: 'Link', produk: 'Produk unggulan', profil: 'Profil', gaya: 'Tampilan', lihat: 'Pratinjau' };
const IKON = ['fas fa-store', 'fas fa-shopping-bag', 'fas fa-tshirt', 'fas fa-gamepad', 'fas fa-city', 'fas fa-newspaper', 'fas fa-images', 'fas fa-music', 'fas fa-fire', 'fas fa-star', 'fas fa-ticket-alt', 'fas fa-truck', 'fas fa-calendar', 'fas fa-map-marker-alt', 'fas fa-futbol', 'fas fa-podcast', 'fas fa-comments', 'fas fa-envelope', 'fas fa-phone', 'fas fa-link'];
const SOSIAL = ['fab fa-instagram', 'fab fa-whatsapp', 'fab fa-tiktok', 'fab fa-youtube', 'fab fa-facebook', 'fab fa-twitter', 'fab fa-telegram', 'fab fa-spotify', 'fab fa-discord', 'fab fa-pinterest', 'fas fa-envelope'];
const BENTUK = { bulat: 'Bulat', lengkung: 'Lengkung', kotak: 'Kotak' }, ISI = { penuh: 'Penuh', garis: 'Garis tepi' };
const namaIkon = k => k.replace(/^fa[bs] fa-/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());

let alat = null;                    // { toast, esc, errMsg, fotoKecil, barang } dari web-admin.js
let tersimpan = null, draf = null;  // null = belum terbaca
let berubah = false, menyimpan = false, bagian = 'link', terbuka = null;   // terbuka = isi daftar yang sedang diedit

export function initLink(a) {
    if (alat) return;
    alat = a;
    const isi = $('hlList');
    isi.addEventListener('input', e => {
        const t = e.target, k = t.dataset.k;
        if (!k) return;
        sasaran(t)[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? Number(t.value) : t.value;
        t.classList.remove('salah');
        const baris = t.closest('[data-i]');
        if (baris && k === 'judul') baris.querySelector('.hl-nama b').textContent = t.value || 'Belum ada judul';
        if (baris && k === 'url') baris.querySelector('.hl-nama small').textContent = t.value;
        if (k === 'tampil') baris.classList.toggle('mati', !t.checked);
        ubah(k === 'logo');
    });
    isi.addEventListener('change', e => {
        if (e.target.type === 'file') unggah(e.target);
        if (e.target.id === 'hlPilih') {
            const p = alat.barang().find(x => x.id === e.target.value);
            if (p) tambah({ judul: p.nama, url: alamatProduk(p.nama), foto: p.thumbnail || '', ukuran: 3, letak: 50, tampil: true });
        }
    });
    isi.addEventListener('click', e => {
        const b = e.target.closest('[data-aksi]');
        if (!b) return;
        const baris = b.closest('[data-i]'), d = baris && draf[baris.dataset.d], i = baris && Number(baris.dataset.i);
        ({
            buka: () => { terbuka = terbuka === d[i] ? null : d[i]; gambar(); },
            naik: () => { [d[i - 1], d[i]] = [d[i], d[i - 1]]; ubah(true); fokus(baris.dataset.d, i - 1, 'naik'); },
            turun: () => { [d[i + 1], d[i]] = [d[i], d[i + 1]]; ubah(true); fokus(baris.dataset.d, i + 1, 'turun'); },
            hapus: () => { if (!confirm(`Hapus ${d[i].judul ? '"' + d[i].judul + '"' : 'yang ini'}? Kalau cuma mau disembunyikan, matikan saja sakelarnya.`)) return; d.splice(i, 1); ubah(true); },
            atur: () => { sasaran(b)[b.dataset.k] = b.dataset.k === 'ukuran' ? Number(b.dataset.v) : b.dataset.v; if (b.dataset.k === 'ikon' && 'foto' in sasaran(b)) sasaran(b).foto = ''; ubah(true); },
            link: () => tambah({ ikon: 'fas fa-link', judul: '', url: '', foto: '', tampil: true }),
            kepala: () => tambah({ kepala: true, judul: '', tampil: true }),
            produk: () => tambah({ judul: '', url: '', foto: '', ukuran: 3, letak: 50, tampil: true }),
            sosial: () => tambah({ ikon: SOSIAL[0], url: '', tampil: true }, 'sosial'),
            bawaan: () => { draf.gaya = { ...BAWAAN.gaya }; ubah(true); },
        })[b.dataset.aksi]();
    });
    $('hlChips').addEventListener('click', e => { const b = e.target.closest('[data-bagian]'); if (b) { bagian = b.dataset.bagian; terbuka = null; gambar(); } });
    $('hlBatal').addEventListener('click', () => { berubah = false; terbuka = null; draf = lengkapi(tersimpan); gambar(); });
    $('hlSimpan').addEventListener('click', simpan);
    $('hlPratinjau').addEventListener('load', kirim);
    gambar();
    listenHalamanLink(d => {
        tersimpan = lengkapi(d);
        if (!berubah) { draf = lengkapi(tersimpan); terbuka = null; gambar(); } else keadaan();     // yang sedang diketik tidak ditimpa
    }, e => {
        console.warn('Halaman link tidak terbaca:', e);
        if (!tersimpan) $('hlList').innerHTML = '<div class="tl-info">Isi yang tersimpan belum bisa dibaca. Muat ulang halaman ini. Halamannya sendiri tidak berubah.</div>';
    });
}

// Objek yang diubah sebuah isian: satu baris daftar, atau bagian profil/gaya
function sasaran(t) {
    const baris = t.closest('[data-i]');
    return baris ? draf[baris.dataset.d][Number(baris.dataset.i)] : t.dataset.d ? draf[t.dataset.d] : draf;
}
function tambah(x, d = bagian) { draf[d].push(x); terbuka = x; ubah(true); fokus(d, draf[d].length - 1); }
function fokus(d, i, aksi) {
    const baris = $('hlList').querySelector(`[data-d="${d}"][data-i="${i}"]`);
    (aksi ? baris?.querySelector(`[data-aksi="${aksi}"]:not(:disabled)`) : baris?.querySelector('.hl-badan input'))?.focus();
}
function ubah(ulang) { berubah = true; ulang ? gambar() : keadaan(); }
// hanya terkirim kalau iframe memang sedang membuka gloriam.id
function kirim() { if (draf) $('hlPratinjau').contentWindow?.postMessage({ fvck: 'link', isi: draf }, SITUS); }

const foto = u => u.startsWith('/') ? SITUS + u : alat.fotoKecil(u, 300);
const isian = (label, k, nilai, atur = '') => `<div class="form-group"><label>${label}<input type="text" data-k="${k}" value="${alat.esc(nilai)}" autocomplete="off" ${atur}></label></div>`;
const sakelar = (nilai, atur, label) => `<label class="hl-sk"><input type="checkbox" role="switch" ${atur}${nilai ? ' checked' : ''} aria-label="${alat.esc(label)}"><i></i></label>`;
const pilihan = (isi, k, nilai, d = '') => `<div class="hl-pilih">${Object.entries(isi).map(([v, n]) => `<button type="button" class="filter-btn${String(nilai) === v ? ' active' : ''}" aria-pressed="${String(nilai) === v}" data-aksi="atur" data-d="${d}" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
const ikonPilih = (daftar, x) => `<div class="hl-ikon-pilih">${daftar.map(k => `<button type="button" data-aksi="atur" data-k="ikon" data-v="${k}" aria-label="${namaIkon(k)}" aria-pressed="${!x.foto && x.ikon === k}"><i class="${k}"></i></button>`).join('')}</div>`;
const unggahan = (x, teks, atur = '') => `<label class="hl-foto">${x.foto ? `<img src="${alat.esc(foto(x.foto))}" alt="">` : '<i class="fas fa-camera"></i>'}<span>${teks}</span><input type="file" accept="image/*" ${atur}></label>`;

function baris(d, x, i) {
    const { esc } = alat, buka = terbuka === x, n = draf[d].length, judul = d === 'sosial' ? namaIkon(x.ikon) : x.judul || 'Belum ada judul';
    const gambarKecil = x.kepala ? '<i class="fas fa-heading"></i>' : x.foto ? `<img src="${esc(foto(x.foto))}" alt="">` : `<i class="${esc(x.ikon || 'fas fa-image')}"></i>`;
    const badan = () => x.kepala ? isian('Tulisan judul', 'judul', x.judul, 'maxlength="60"')
        : d === 'sosial' ? ikonPilih(SOSIAL, x) + isian('Alamat', 'url', x.url, 'inputmode="url" placeholder="https://instagram.com/..."')
        : isian('Judul', 'judul', x.judul, 'maxlength="80"') + isian('Alamat', 'url', x.url, 'inputmode="url" placeholder="https://..."')
        + (d === 'link' ? `<div class="hl-label">Gambar di kiri tombol</div>${ikonPilih([...SOSIAL.slice(0, -1), ...IKON], x)}${unggahan(x, x.foto ? 'Ganti foto' : 'Pakai foto sendiri')}`
            : `${unggahan(x, x.foto ? 'Ganti foto' : 'Pilih foto')}
            <div class="hl-label">Ukuran</div>${pilihan({ 2: '2 tumpuk', 3: '3 tumpuk' }, 'ukuran', x.ukuran)}
            <label class="hl-label">Geser foto ke atas atau bawah<input type="range" min="0" max="100" data-k="letak" value="${Number(x.letak)}"></label>`);
    return `<div class="hl-item${x.tampil === false ? ' mati' : ''}" data-d="${d}" data-i="${i}">
        <div class="hl-baris">
            <div class="hl-urut"><button type="button" data-aksi="naik" aria-label="Naikkan ${esc(judul)}"${i ? '' : ' disabled'}><i class="fas fa-chevron-up"></i></button><button type="button" data-aksi="turun" aria-label="Turunkan ${esc(judul)}"${i < n - 1 ? '' : ' disabled'}><i class="fas fa-chevron-down"></i></button></div>
            <button type="button" class="hl-buka" data-aksi="buka" aria-expanded="${buka}"><span class="hl-gbr">${gambarKecil}</span><span class="hl-nama"><b>${esc(judul)}</b><small>${x.kepala ? 'Judul pemisah' : esc(x.url)}</small></span><i class="fas fa-pen"></i></button>
            ${sakelar(x.tampil !== false, 'data-k="tampil"', 'Tampilkan ' + judul)}
        </div>
        ${buka ? `<div class="hl-badan">${badan()}<button type="button" class="hl-hapus" data-aksi="hapus"><i class="fas fa-trash"></i> Hapus</button></div>` : ''}
    </div>`;
}
const daftar = (d, kosong) => draf[d].map((x, i) => baris(d, x, i)).join('') || `<div class="tl-info">${kosong}</div>`;
const tombolTambah = (aksi, teks) => `<button type="button" class="tb-add" data-aksi="${aksi}"><i class="fas fa-plus"></i> ${teks}</button>`;

const ISI_BAGIAN = {
    link: () => daftar('link', 'Belum ada link.') + `<div class="hl-tambah">${tombolTambah('link', 'Tambah link')}${tombolTambah('kepala', 'Tambah judul pemisah')}</div>`,
    produk: () => {
        const ada = new Set(draf.produk.map(x => x.url)), { esc } = alat;
        const barang = alat.barang().filter(p => p.nama && !ada.has(alamatProduk(p.nama))).sort((a, b) => (a.badge === 'sold') - (b.badge === 'sold') || (b.order || 0) - (a.order || 0));
        return `<div class="hl-saklar"><span><b>Tampilkan produk unggulan</b><small>Kartu foto di atas semua link, mengarah ke halaman produknya.</small></span>${sakelar(draf.produkTampil, 'data-k="produkTampil"', 'Tampilkan produk unggulan')}</div>`
            + daftar('produk', 'Belum ada produk unggulan.')
            + `<div class="hl-tambah"><select id="hlPilih" aria-label="Tambah produk dari toko"><option value="">+ Tambah produk dari toko</option>${barang.map(p => `<option value="${esc(p.id)}">${esc(p.nama)}${p.badge === 'sold' ? ' (sold out)' : ''}</option>`).join('')}</select>${tombolTambah('produk', 'Buat kartu sendiri')}</div>`;
    },
    profil: () => `<div class="hl-kotak">${unggahan(draf.profil, 'Ganti foto profil', 'data-d="profil"')}
        <div class="hl-saklar"><span><b>Pakai logo grafiti Gloriam</b><small>Kalau dimatikan, yang tampil nama dalam huruf biasa.</small></span>${sakelar(draf.profil.logo, 'data-d="profil" data-k="logo"', 'Pakai logo grafiti Gloriam')}</div>
        ${draf.profil.logo ? '' : isian('Nama', 'nama', draf.profil.nama, 'data-d="profil" maxlength="40"')}
        <div class="form-group"><label>Kalimat di bawah nama<textarea data-d="profil" data-k="bio" rows="2" maxlength="160">${alat.esc(draf.profil.bio)}</textarea></label></div></div>
        <div class="hl-label">Ikon kecil di bawah nama</div>${daftar('sosial', 'Belum ada ikon.')}<div class="hl-tambah">${tombolTambah('sosial', 'Tambah ikon')}</div>`,
    gaya: () => { const g = draf.gaya, warna = (k, n) => `<label class="hl-warna"><input type="color" data-d="gaya" data-k="${k}" value="${alat.esc(g[k])}"><span>${n}</span></label>`;
        return `<div class="hl-kotak"><div class="hl-label">Warna</div><div class="hl-warna-baris">${warna('latar', 'Latar')}${warna('tombol', 'Tombol')}${warna('teks', 'Tulisan tombol')}</div>
        <div class="hl-saklar"><span><b>Motif garis di latar</b></span>${sakelar(g.motif, 'data-d="gaya" data-k="motif"', 'Motif garis di latar')}</div>
        <div class="hl-label">Bentuk tombol</div>${pilihan(BENTUK, 'bentuk', g.bentuk, 'gaya')}
        <div class="hl-label">Isi tombol</div>${pilihan(ISI, 'isi', g.isi, 'gaya')}
        <button type="button" class="btn-cancel" data-aksi="bawaan">Kembalikan tampilan bawaan</button></div>`; },
    lihat: () => '',
};

function gambar() {
    $('hl').dataset.bagian = bagian;
    $('hlChips').innerHTML = Object.entries(BAGIAN).map(([k, n]) => `<button type="button" class="tl-chip${k === bagian ? ' on' : ''}" data-bagian="${k}" aria-pressed="${k === bagian}">${n}</button>`).join('');
    $('hlList').innerHTML = draf ? ISI_BAGIAN[bagian]() : '<div class="tl-info">Memuat...</div>';
    keadaan();
}
function keadaan() {
    $('hlInfo').textContent = !draf ? '' : berubah ? 'Belum disimpan. Pengunjung masih melihat yang lama.' : 'Ini yang sekarang tampil di gloriam.id/lineup.';
    $('hlSimpan').disabled = !berubah || menyimpan;
    $('hlBatal').hidden = !berubah;
    kirim();
}

async function unggah(input) {
    const file = input.files[0], x = sasaran(input), layar = $('uploadOverlay');
    if (!file) return;
    $('uploadText').innerText = 'Mengunggah foto'; layar.style.display = 'flex';   // menutup layar, jadi tidak bisa menyimpan sebelum fotonya jadi
    const url = await uploadGambar(file, 'galeri');
    layar.style.display = 'none';
    if (url) x.foto = url; else alat.toast('Foto gagal diunggah. Coba lagi, atau pakai foto yang lebih kecil dari 10 MB.', true);
    url ? ubah(true) : gambar();
}

async function simpan() {
    if (menyimpan || !tersimpan || !berubah) return;
    const { data, salah } = periksa(draf);
    if (salah) {
        const [d, i, k, pesan] = salah;
        bagian = d === 'sosial' ? 'profil' : d; terbuka = i === null ? null : draf[d][i]; gambar();
        const kotak = $('hlList').querySelector(i === null ? `[data-k="${k}"]` : `[data-d="${d}"][data-i="${i}"] .hl-badan [data-k="${k}"]`);
        kotak?.classList.add('salah'); kotak?.focus();
        return alat.toast(pesan, true);
    }
    menyimpan = true; $('hlSimpan').textContent = 'Menyimpan...'; $('hl').inert = true; keadaan();
    try {
        await saveHalamanLink(data);
        tersimpan = data; draf = lengkapi(data); berubah = false; terbuka = null;
        alat.toast('Tersimpan. gloriam.id/lineup sudah berubah.');
    } catch (e) { console.error('Gagal simpan halaman link:', e); alat.toast('Gagal menyimpan: ' + alat.errMsg(e), true); }
    menyimpan = false; $('hlSimpan').textContent = 'Simpan'; $('hl').inert = false;
    gambar();
}
