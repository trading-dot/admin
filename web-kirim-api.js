/* Tab Pengiriman > API.CO.ID: buat resi J&T dengan satu tombol lewat server toko (payment-worker/kirim.js).
   Alurnya selalu dua langkah: KIRIM = hitung ongkir dan tampilkan ringkasan, BUAT RESI = baru memotong saldo.
   Mode "uji" tidak menyimpan resi ke pesanan dan tidak mengirim email ke pelanggan. */
import { esc, normKey, ekstrakKecamatan, totalPcsOrder } from './web-admin-kirim.js?v=20261231';
import { PAYMENT_API } from './web-payment-config.js';
import { TOKO } from './web-toko.js?v=1';

const WILAYAH = 'https://fucktherules.my.id/wilayah.json?v=1';
const SIMPAN = TOKO.simpan + '_kirim_api_v1';
const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

/* Alamat checkout selalu "detail, kelurahan, Kec. X, kota, provinsi kodepos". Balas kode kecamatan, atau '' bila tidak pasti. */
const huruf = s => normKey(s).replace(/[^a-z0-9]/g, '');
const inti = s => huruf(normKey(s).replace(/\b(kabupaten|kab|kota|administrasi|adm)\b\.?/g, ' '));
export function kodeKecamatan(alamat, w) {
    const kec = huruf(ekstrakKecamatan(alamat)), bag = String(alamat || '').split(',').map(s => s.trim());
    const i = bag.map(s => /^kec(amatan)?\.?\s/i.test(s)).lastIndexOf(true);
    if (!kec || i < 0 || !bag[i + 1]) return '';
    const kota = bag[i + 1], prov = huruf(String(bag[i + 2] || '').replace(/\d{5}\s*$/, ''));
    const kab = [];
    w.provinces[''].forEach(([p, nama]) => (w.regencies[p] || []).forEach(([id, n]) => kab.push({ id, n, prov: huruf(nama) })));
    const cari = f => kab.filter(f).flatMap(k => (w.districts[k.id] || []).filter(d => huruf(d[1]) === kec).map(d => d[0]));
    for (const f of [k => huruf(k.n) === huruf(kota) && k.prov === prov, k => huruf(k.n) === huruf(kota), k => inti(k.n) === inti(kota)]) {
        const c = cari(f);
        if (c.length) return c.length === 1 ? c[0] : '';        // lebih dari satu kemungkinan: jangan menebak
    }
    return '';
}

export function initKirimApi({ deps, $, orders, idOf, cek, refresh }) {
    const S = { info: null, galat: '', memuat: false, sibuk: false, rencana: null, ubahAlamat: false, uji: new Map(), wilayah: null, cfg: { gram: '250', cara: 'jemput' } };
    try { Object.assign(S.cfg, JSON.parse(localStorage.getItem(SIMPAN) || '{}')); } catch (e) { /* pakai bawaan */ }
    const uji = () => !S.info || S.info.mode !== 'live';

    async function minta(jalur, isi) {
        const r = await fetch(PAYMENT_API + '/kirim/' + jalur + TOKO.query, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await deps.token() }, body: JSON.stringify(isi || {}) });
        if (r.ok && /pdf/.test(r.headers.get('Content-Type') || '')) return r.blob();
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(d.error || 'Server membalas ' + r.status), { status: r.status });
        return d;
    }
    async function muat() {
        if (S.memuat) return;
        S.memuat = true; S.galat = ''; gambar();
        try { S.info = await minta('info'); } catch (e) { S.info = null; S.galat = e.message === 'Failed to fetch' ? 'Server pengiriman belum bisa dihubungi.' : e.message; }
        S.memuat = false; gambar();
    }

    /* ---------- tampilan ---------- */
    const besok = () => new Date(Date.now() + 31 * 3600e3).toISOString().slice(0, 10) + 'T10:00';   // besok jam 10 WIB
    function gambar() {
        const el = $('kApi');
        if (!el) return;
        if (S.memuat && !S.info) { el.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Menghubungi api.co.id...</div>'; return; }
        if (S.galat) { el.innerHTML = `<div class="rk-note">${esc(S.galat)}</div><button class="btn-sm btn-bukti rk-btn-fit" style="margin:10px 0 16px" data-act="api-muat">Coba lagi</button>`; return; }
        if (!S.info) return;
        const i = S.info, jemput = $('apiJemput') ? $('apiJemput').value : besok();
        const kepala = `<div class="rk-note" style="margin:0 0 14px">${uji() ? '<b>Mode uji.</b> Tidak ada paket atau biaya sungguhan. Resi uji tidak disimpan ke pesanan dan pelanggan tidak menerima email.' : '<b>Mode asli.</b> Membuat resi memotong saldo, lalu pelanggan otomatis menerima email.'}<br>Saldo${uji() ? ' uji' : ''}: <b>${rp(i.saldo)}</b></div>`;
        if (!i.alamat || S.ubahAlamat) {
            const a = i.alamat || {}, v = x => ` value="${esc(x || '')}"`;
            el.innerHTML = kepala + `<div class="rk-card"><div class="rk-prod">Alamat pengirim</div>
                <div class="rk-hint">${i.alamat ? 'Dipakai untuk resi berikutnya. Resi yang sudah dibuat tidak berubah.' : 'Isi sekali saja.'} Kecamatan tetap Ngemplak, Sleman, sama dengan asal ongkir di toko.</div>
                <div class="rk-bar">
                    <div class="rk-field"><label for="apiNama">Nama pengirim</label><input id="apiNama" type="text" maxlength="30"${v(a.nama)}></div>
                    <div class="rk-field"><label for="apiHp">Nomor HP</label><input id="apiHp" type="tel" maxlength="20"${v(a.hp)}></div>
                    <div class="rk-field"><label for="apiPos">Kode pos</label><input id="apiPos" type="text" inputmode="numeric" maxlength="5"${v(a.pos)}></div>
                </div>
                <div class="rk-bar"><div class="rk-field"><label for="apiAlamat">Alamat lengkap</label><input id="apiAlamat" type="text" maxlength="300"${v(a.teks)}></div></div>
                <button class="add-btn" style="margin-top:14px" data-act="api-alamat">Simpan alamat</button>${i.alamat ? '<button class="btn-sm btn-bukti rk-btn-fit" style="margin-top:12px" data-act="api-alamat-tutup">Batal</button>' : ''}</div>`;
            return;
        }
        el.innerHTML = kepala + `<div class="rk-bar">
                <div class="rk-field"><label for="apiGram">Berat per kaos (gram)</label><input id="apiGram" type="number" min="100" max="5000" value="${esc(S.cfg.gram)}"></div>
                <div class="rk-field"><label for="apiCara">Cara kirim</label><select id="apiCara"><option value="jemput">Dijemput kurir</option><option value="antar"${S.cfg.cara === 'antar' ? ' selected' : ''}>Antar sendiri ke gerai</option></select></div>
                <div class="rk-field" id="apiJemputWrap"${S.cfg.cara === 'antar' ? ' style="display:none"' : ''}><label for="apiJemput">Waktu jemput (WIB)</label><input id="apiJemput" type="datetime-local" value="${esc(jemput)}"></div>
            </div>
            <div class="rk-hint">Dikirim dari: ${esc(i.alamat.nama)}, ${esc(i.alamat.teks)}</div>
            <button class="btn-sm btn-bukti rk-btn-fit" style="margin:-6px 0 16px" data-act="api-alamat-ubah">Ubah alamat</button>` + rencanaHTML();
    }
    function rencanaHTML() {
        const r = S.rencana;
        if (!r) return '';
        const siap = r.filter(x => x.tarif && !x.selesai), total = siap.reduce((s, x) => s + x.tarif.total, 0);
        const kurang = S.info && total > S.info.saldo;
        return `<div class="rk-card" id="apiRencana"><div class="rk-prod">${S.sibuk ? 'Memproses...' : siap.length ? 'Cek dulu sebelum membuat resi' : 'Hasil'}</div>
            ${r.map(x => `<div class="rk-line" style="align-items:flex-start"><span>${esc(idOf(x.o))} · ${esc(x.o.nama || '')}${x.ket ? `<br><small${x.gagal ? ' style="color:#b3261e"' : ''}>${esc(x.ket)}</small>` : ''}
                ${x.ragu ? `<br><button class="btn-sm btn-bukti" data-act="api-paksa" data-id="${esc(x.o.id)}">Sudah saya cek, belum terbuat</button>` : ''}</span><b>${x.tarif ? rp(x.tarif.total) : '-'}</b></div>`).join('')}
            ${siap.length ? `<div class="rk-line rk-total rk-grand"><span>Total ongkir</span><b>${rp(total)}</b></div>` : ''}
            ${kurang ? '<div class="rk-note">Saldo tidak cukup untuk semua pesanan ini.</div>' : ''}
            ${S.sibuk ? '' : `<div class="rk-krow-actions">
                <button class="btn-sm btn-bukti" data-act="api-tutup">${siap.length ? 'Batal' : 'Tutup'}</button>
                ${siap.length ? `<button class="btn-sm btn-approve" data-act="api-buat"${kurang ? ' disabled style="opacity:.4;cursor:not-allowed"' : ''}>Buat ${siap.length} resi${uji() ? ' uji' : ''}</button>` : ''}</div>`}</div>`;
    }
    const tombol = o => {
        const id = esc(o.id), u = S.uji.get(o.id), b = (act, kelas, l) => `<button class="btn-sm ${kelas}" data-act="${act}" data-id="${id}">${l}</button>`;
        if (o.kirimVia === 'api.co.id' && o.resi) return b('api-label', 'btn-approve', 'Cetak label') + b('api-batal', 'btn-reject', 'Batalkan kiriman');
        if (o.resi) return '';
        if (u && uji()) return b('api-label', 'btn-approve', 'Label uji') + b('api-batal', 'btn-reject', 'Batalkan uji');
        return b('api-kirim', 'btn-approve', '<i class="fas fa-paper-plane"></i> Kirim');
    };
    const baris = o => { const u = S.uji.get(o.id); return u && uji() ? `<div class="rk-krow-line">Resi uji: <b>${esc(u)}</b></div>` : ''; };

    /* ---------- langkah 1: ongkir ---------- */
    async function siapkan(list) {
        if (S.sibuk) return;
        if (S.ubahAlamat) return deps.toast('Simpan atau batalkan ubah alamat dulu', true);
        if (!S.info || !S.info.alamat) return deps.toast(S.info ? 'Isi alamat pengirim dulu' : 'api.co.id belum terhubung', true);
        if (!list.length) return deps.toast('Pilih minimal 1 order dulu', true);
        S.sibuk = true;
        S.rencana = list.map(o => ({ o, ket: 'Menunggu...' }));
        gambar(); $('kApi').scrollIntoView({ block: 'start' });
        const gagal = (x, ket) => { x.ket = ket; x.gagal = true; };
        try { S.wilayah = S.wilayah || await fetch(WILAYAH).then(r => { if (!r.ok) throw new Error(); return r.json(); }); } catch (e) { S.wilayah = null; }
        for (const x of S.rencana) {
            const o = x.o, kurang = cek(o), tujuan = S.wilayah ? kodeKecamatan(o.alamat, S.wilayah) : '';
            if (o.status !== 'lunas') gagal(x, 'Masih DP, tunggu pelunasan.');
            else if (o.resi) gagal(x, 'Sudah punya resi.');
            else if (!o.kodePelunasan) gagal(x, 'Belum punya ID pesanan. Buka Order, tombol ..., Sinkronkan order lama.');
            else if (kurang.length) gagal(x, kurang.join('; '));
            else if (!S.wilayah) gagal(x, 'Daftar kecamatan gagal dimuat. Coba lagi.');
            else if (!tujuan) gagal(x, 'Kecamatan di alamat tidak dikenali. Kirim manual lewat KirimAja atau J&T.');
            else try {
                const t = await minta('tarif', { id: o.id, tujuan, gram: Math.max(100, totalPcsOrder(o) * (Number(S.cfg.gram) || 250)), cara: S.cfg.cara, alamatId: S.info.alamat.id });
                if (t.ada) { await selesai(x, t); } else { x.tarif = t; x.ket = 'J&T EZ' + (t.etd ? ' · ' + t.etd + (/hari/i.test(t.etd) ? '' : ' hari') : ''); }
            } catch (e) { gagal(x, e.message); }
            gambar();
        }
        S.sibuk = false; gambar();
    }

    /* ---------- langkah 2: buat resi ---------- */
    async function selesai(x, h) {
        x.selesai = true;
        if (!h.resi) { x.ket = 'Order terbuat, resi belum terbit. Tekan Kirim lagi beberapa menit lagi, saldo tidak terpotong dua kali.'; return; }
        if (h.mode !== 'live') { S.uji.set(x.o.id, h.resi); x.ket = 'Resi uji ' + h.resi; return; }
        try {
            const r = await deps.simpanResi(x.o, h.resi);            // fungsi yang sudah ada: pesanan, Cek Resi, timeline, email
            await deps.tandaiKirim(x.o, { kirimVia: 'api.co.id', statusKirim: 'dikirim' });
            deps.patchOrder(x.o.id, { resi: r.resi, resiAt: r.resiAt || null, kirimVia: 'api.co.id', statusKirim: 'dikirim' });
            x.ket = 'Resi ' + h.resi + ' · email dikirim ke pelanggan';
        } catch (e) { console.error(e); x.gagal = true; x.ket = `Resi ${h.resi} sudah terbuat tetapi gagal disimpan (${deps.errMsg(e)}). Tekan Kirim lagi untuk menyimpannya, saldo tidak terpotong dua kali.`; }
    }
    async function buat(hanya) {
        if (S.sibuk || !S.rencana) return;
        const list = S.rencana.filter(x => x.tarif && !x.selesai && (!hanya || x.o.id === hanya)), total = list.reduce((s, x) => s + x.tarif.total, 0);
        if (!list.length) return;
        let jemput = '';
        if (S.cfg.cara !== 'antar') {
            const v = $('apiJemput').value; jemput = v ? v + ':00+07:00' : '';
            if (!(Date.parse(jemput) > Date.now())) return deps.toast('Waktu jemput sudah lewat', true);
        }
        if (!uji() && !confirm(`Buat ${list.length} resi J&T?\n\nSaldo terpotong ${rp(total)} dan pelanggan langsung menerima email.`)) return;
        S.sibuk = true;
        for (const x of list) {
            x.ket = 'Membuat resi...'; x.gagal = false; x.ragu = false; gambar();
            try { await selesai(x, await minta('buat', { id: x.o.id, quote: x.tarif.quote, kurir: x.tarif.kurir, layanan: x.tarif.layanan, jemput, paksa: !!hanya })); }
            catch (e) { x.gagal = true; x.ket = e.message; x.ragu = e.status === 428; }
        }
        S.sibuk = false;
        try { S.info = await minta('info'); } catch (e) { /* saldo lama tetap tampil */ }
        gambar(); refresh(true);
        const n = list.filter(x => x.selesai && !x.gagal).length;
        deps.toast(`${n} dari ${list.length} resi${uji() ? ' uji' : ''} dibuat`, n < list.length);
    }

    async function label(id) {
        const w = window.open('', '_blank');                         // dibuka sebelum menunggu server supaya tidak diblokir browser
        try { const u = URL.createObjectURL(await minta('label', { id })); if (w) w.location = u; else location.href = u; }
        catch (e) { if (w) w.close(); deps.toast(e.message, true); }
    }
    async function batal(id) {
        const o = orders().find(x => x.id === id);
        if (!o || !confirm(`Batalkan kiriman ${idOf(o)}?\n\nHanya bisa sebelum paket dijemput.`)) return;
        try {
            const r = await minta('batal', { id });
            if (r.mode === 'live') {
                await deps.simpanResi(o, ''); await deps.tandaiKirim(o, { kirimVia: '', statusKirim: 'siap' });
                deps.patchOrder(id, { resi: '', resiAt: null, kirimVia: '', statusKirim: 'siap' });
            } else S.uji.delete(id);
            deps.toast('Kiriman dibatalkan ✓'); muat(); refresh(true);
        } catch (e) { deps.toast(e.message, true); }
    }
    async function simpanAlamat() {
        try { await minta('alamat', { nama: $('apiNama').value, hp: $('apiHp').value, pos: $('apiPos').value, alamat: $('apiAlamat').value }); S.ubahAlamat = false; S.rencana = null; deps.toast('Alamat disimpan ✓'); await muat(); }
        catch (e) { deps.toast(e.message, true); }
    }

    return {
        tombol, baris, siapkan,
        buka() { if (!S.info && !S.galat) muat(); else gambar(); },
        klik(act, id) {
            if (act === 'api-muat') return muat();
            if (act === 'api-alamat') return simpanAlamat();
            if (act === 'api-alamat-ubah' || act === 'api-alamat-tutup') { if (S.sibuk) return; S.ubahAlamat = act === 'api-alamat-ubah'; return gambar(); }
            if (act === 'api-kirim') return siapkan(orders().filter(o => o.id === id));
            if (act === 'api-buat') return buat();
            if (act === 'api-paksa') return buat(id);
            if (act === 'api-tutup') { S.rencana = null; return gambar(); }
            if (act === 'api-label') return label(id);
            if (act === 'api-batal') return batal(id);
        },
        ubah(t) {
            if (t.id !== 'apiGram' && t.id !== 'apiCara') return;
            S.cfg[t.id === 'apiGram' ? 'gram' : 'cara'] = t.value;
            S.rencana = null;                                        // ongkir lama tidak berlaku lagi
            try { localStorage.setItem(SIMPAN, JSON.stringify(S.cfg)); } catch (e) { /* tetap jalan untuk sesi ini */ }
            gambar();
        }
    };
}
