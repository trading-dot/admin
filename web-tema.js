// Toko > Tema Web: satu pilihan tampilan untuk toko dan jurnal.
// Data: settings/tema { aktif: 'default' (Hitam Putih) | 'ceria' (tampilan asli) | 'warna' | 'angin' | 'lapang' } (lihat web-firebase.js). Belum pernah disimpan atau tidak terbaca = Hitam Putih.
import { listenTema, saveTema } from './web-firebase.js?v=20261235';

const $ = id => document.getElementById(id);
const TOKO = 'https://gloriam.id/', JURNAL = 'https://jurnal.gloriam.id/';
const TEMA = [
    ['default', 'Hitam Putih', 'Bawaan: putih bersih, huruf tebal kapital, tombol dan kaki halaman hitam.'],
    ['ceria', 'Ceria', 'Tampilan asli dulu: hijau, ungu, kartu bulat, huruf tulisan tangan.'],
    ['warna', 'Warna', 'Satu layar satu warna, nama produk raksasa di belakang kaosnya.'],
    ['angin', 'Angin', 'Langit biru muda, huruf tipis miring, banyak ruang kosong.'],
    ['lapang', 'Lapang', 'Banner selebar layar, latar putih, produk tanpa kotak.'],
];
const nama = k => TEMA.find(t => t[0] === k)[1];

let alat = null;          // { toast, errMsg } dari web-admin.js
let aktif = null;         // tema yang dipakai sekarang; null = belum terbaca
let menyimpan = '';

export function initTema(a) {
    if (alat) return;
    alat = a;
    $('tmList').addEventListener('click', e => {
        const b = e.target.closest('[data-pakai]');
        if (b) pakai(b.dataset.pakai);
    });
    gambar();
    listenTema(t => { aktif = t; gambar(); }, e => {
        console.warn('Tema tidak terbaca:', e);
        if (aktif) return;
        $('tmInfo').textContent = 'Tema yang dipakai belum bisa dibaca. Muat ulang halaman ini. Toko dan jurnal tidak berubah.';
    });
}

function gambar() {
    $('tmList').innerHTML = TEMA.map(([k, n, ket]) => {
        const dipakai = k === aktif, lihat = `${n}, dibuka di tab baru`;
        return `<article class="tm-kartu${dipakai ? ' dipakai' : ''}">
            <div class="tm-foto"><img src="tema/${k}.webp?v=2" width="348" height="640" alt="Contoh beranda toko dengan tema ${n}" loading="lazy">${dipakai ? '<span class="tm-tanda"><i class="fas fa-check"></i> Dipakai</span>' : ''}</div>
            <div class="tm-isi">
                <h3>${n}</h3>
                <p>${ket}</p>
                <div class="tm-lihat"><span>Lihat dulu:</span>
                    <a href="${TOKO}?tema=${k}" target="_blank" rel="noopener" aria-label="Lihat toko dengan tema ${lihat}">Toko</a>
                    <a href="${JURNAL}?tema=${k}" target="_blank" rel="noopener" aria-label="Lihat jurnal dengan tema ${lihat}">Jurnal</a>
                </div>
                <button type="button" class="btn-save" data-pakai="${k}"${!aktif || dipakai || menyimpan ? ' disabled' : ''}>${menyimpan === k ? 'Mengganti...' : dipakai ? 'Sedang dipakai' : `Pakai ${n}`}</button>
            </div>
        </article>`;
    }).join('');
    $('tmInfo').textContent = aktif ? `Toko dan jurnal sekarang memakai tema ${nama(aktif)}.` : 'Memuat...';
}

async function pakai(k) {
    if (menyimpan || !aktif || k === aktif) return;
    if (!confirm(`Ganti tampilan toko dan jurnal ke tema ${nama(k)}? Pengunjung langsung melihatnya.`)) return;
    menyimpan = k; gambar();
    try {
        await saveTema(k);
        aktif = k;
        alat.toast(`Tema ${nama(k)} dipakai di toko dan jurnal.`);
    } catch (e) { console.error('Gagal mengganti tema:', e); alat.toast('Gagal mengganti tema: ' + alat.errMsg(e), true); }
    menyimpan = ''; gambar();
}
