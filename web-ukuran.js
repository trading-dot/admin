// Toko > Tabel Ukuran: angka "Panduan Ukuran" (lebar dan panjang) yang tampil di toko dan di game.
// Data: settings/tabelUkuran (lihat web-firebase.js). Selama belum pernah disimpan, toko dan game memakai angka bawaan.
import { TABEL_UKURAN_BAWAAN, listenTabelUkuran, saveTabelUkuran } from './web-firebase.js?v=20261235';

const $ = id => document.getElementById(id);
const MAKS_BARIS = 15, MAKS_CM = 200;
const URUTAN = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', 'XXXXL', '4XL', '5XL', '6XL'];
const teksCm = n => String(n).replace('.', ',');
const rapiNama = t => String(t).trim().toUpperCase();
const keAngka = t => /^\d+([.,]\d+)?$/.test(String(t).trim()) ? Number(String(t).trim().replace(',', '.')) : NaN;
const keDraf = baris => baris.map(b => ({ u: b.u, l: teksCm(b.l), p: teksCm(b.p) }));
const urutkan = baris => {
    const idx = b => { const i = URUTAN.indexOf(b.u); return i < 0 ? URUTAN.length : i; };
    return [...baris].sort((a, b) => idx(a) - idx(b));
};

let alat = null;                 // { toast, esc, errMsg } dari web-admin.js
let tersimpan = null;            // baris yang sekarang tampil di toko; null = belum terbaca
let draf = [], berubah = false, menyimpan = false;

export function initUkuran(a) {
    if (alat) return;
    alat = a;
    const list = $('tuList');
    list.addEventListener('input', e => {
        const i = e.target.closest('[data-i]'), k = e.target.dataset.k;
        if (!i || !k) return;
        draf[Number(i.dataset.i)][k] = e.target.value;
        e.target.classList.remove('salah');
        berubah = true; keadaan();
    });
    list.addEventListener('click', e => {
        const b = e.target.closest('[data-hapus]');
        if (!b) return;
        draf.splice(Number(b.dataset.hapus), 1);
        berubah = true; gambar();
    });
    $('tuTambah').addEventListener('click', () => {
        draf.push({ u: '', l: '', p: '' });
        berubah = true; gambar();
        list.querySelector('.tu-row:last-child input')?.focus();
    });
    $('tuBatal').addEventListener('click', () => { berubah = false; draf = keDraf(tersimpan || TABEL_UKURAN_BAWAAN); gambar(); });
    $('btnSimpanUkuran').addEventListener('click', simpan);
    listenTabelUkuran(baris => {
        tersimpan = baris || TABEL_UKURAN_BAWAAN;
        if (!berubah) { draf = keDraf(tersimpan); gambar(); } else keadaan();     // yang sedang diketik tidak ditimpa
    }, e => {
        console.warn('Tabel ukuran tidak terbaca:', e);
        if (tersimpan) return;
        list.innerHTML = '';
        $('tuInfo').textContent = 'Angka yang tersimpan belum bisa dibaca. Muat ulang halaman ini. Toko dan game tidak berubah.';
    });
}

function gambar() {
    const { esc } = alat;
    $('tuList').innerHTML = draf.length ? `<div class="tu-row tu-kepala"><span>Ukuran</span><span>Lebar (cm)</span><span>Panjang (cm)</span><span></span></div>` + draf.map((b, i) => `
        <div class="tu-row" data-i="${i}">
            <input type="text" data-k="u" value="${esc(b.u)}" maxlength="10" autocomplete="off" autocapitalize="characters" placeholder="4XL" aria-label="Nama ukuran">
            <input type="text" data-k="l" value="${esc(b.l)}" maxlength="6" autocomplete="off" inputmode="decimal" placeholder="0" aria-label="Lebar ${esc(b.u)} dalam cm">
            <input type="text" data-k="p" value="${esc(b.p)}" maxlength="6" autocomplete="off" inputmode="decimal" placeholder="0" aria-label="Panjang ${esc(b.u)} dalam cm">
            <button type="button" class="tu-hapus" data-hapus="${i}" aria-label="Hapus ukuran ${esc(b.u)}"><i class="fas fa-trash"></i></button>
        </div>`).join('') : '<div class="tl-info">Belum ada ukuran.</div>';
    keadaan();
}

// Lebar/panjang yang lebih kecil dari ukuran di bawahnya biasanya salah ketik: diingatkan, tidak dilarang.
function janggal(baris) {
    for (let i = 1; i < baris.length; i++) for (const [k, nama] of [['l', 'Lebar'], ['p', 'Panjang']]) {
        const a = baris[i - 1], b = baris[i];
        if (URUTAN.includes(a.u) && URUTAN.includes(b.u) && b[k] < a[k]) return `Cek lagi: ${nama.toLowerCase()} ${b.u} (${teksCm(b[k])}) lebih kecil dari ${a.u} (${teksCm(a[k])}).`;
    }
    return '';
}

function keadaan() {
    const siap = !!tersimpan, baris = draf.map(b => ({ u: rapiNama(b.u), l: keAngka(b.l), p: keAngka(b.p) }));
    const ingat = janggal(urutkan(baris.filter(b => b.u && b.l > 0 && b.p > 0)));
    $('tuInfo').textContent = berubah ? 'Ada perubahan yang belum disimpan.' : 'Ini angka yang sekarang tampil di toko dan game.';
    $('tuIngat').textContent = ingat; $('tuIngat').hidden = !ingat;
    $('btnSimpanUkuran').disabled = !siap || !berubah || menyimpan;
    $('tuBatal').hidden = !berubah;
    $('tuTambah').hidden = !siap || draf.length >= MAKS_BARIS;
}

function periksa() {
    const kotak = (i, k) => $('tuList').querySelector(`[data-i="${i}"] [data-k="${k}"]`), salah = [], ada = new Set();
    const baris = draf.map((b, i) => {
        const r = { u: rapiNama(b.u), l: keAngka(b.l), p: keAngka(b.p) };
        if (!r.u) salah.push([i, 'u', 'Nama ukuran belum diisi.']);
        else if (ada.has(r.u)) salah.push([i, 'u', `Ukuran ${r.u} tertulis dua kali.`]);
        ada.add(r.u);
        for (const [k, nama] of [['l', 'Lebar'], ['p', 'Panjang']]) if (!(r[k] > 0 && r[k] <= MAKS_CM)) salah.push([i, k, `${nama} ${r.u || 'ukuran baru'} harus angka 1 sampai ${MAKS_CM}.`]);
        return r;
    });
    $('tuList').querySelectorAll('.salah').forEach(e => e.classList.remove('salah'));
    salah.forEach(([i, k]) => kotak(i, k)?.classList.add('salah'));
    if (salah.length) { kotak(salah[0][0], salah[0][1])?.focus(); alat.toast(salah[0][2], true); return null; }
    if (!baris.length) { alat.toast('Isi minimal satu ukuran.', true); return null; }
    return urutkan(baris);
}

async function simpan() {
    if (menyimpan || !tersimpan) return;
    const baris = periksa();
    if (!baris) return;
    const hilang = tersimpan.map(b => b.u).filter(u => !baris.some(b => b.u === u));
    if (hilang.length && !confirm(`Ukuran ${hilang.join(', ')} akan hilang dari tabel di toko dan game. Lanjut?`)) return;
    const btn = $('btnSimpanUkuran');
    menyimpan = true; btn.textContent = 'Menyimpan...'; $('tuIsi').inert = true; keadaan();
    try {
        await saveTabelUkuran(baris);
        tersimpan = baris; draf = keDraf(baris); berubah = false;
        alat.toast('Tabel ukuran tersimpan. Toko dan game ikut berubah.');
    } catch (e) { console.error('Gagal simpan tabel ukuran:', e); alat.toast('Gagal menyimpan: ' + alat.errMsg(e), true); }
    menyimpan = false; btn.textContent = 'Simpan'; $('tuIsi').inert = false;
    if (berubah) keadaan(); else gambar();
}
