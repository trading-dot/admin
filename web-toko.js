/* Satu panel toko dipakai dua toko: FvcktheRules (bawaan) dan Gloriam (web.html?toko=gloriam).
   Yang berbeda hanya tempat simpan data, awalan ID order, dan alamat web. Semua kunci di sini kunci web publik. */
export const GLORIAM = typeof location !== 'undefined' && new URLSearchParams(location.search).get('toko') === 'gloriam';

const FVCK_FB = {
    apiKey: "AIzaSyCVL_C4opQiKC6fNG_Rw4l-519rQZICH58",
    authDomain: "fvcktherules-store.firebaseapp.com",
    projectId: "fvcktherules-store",
    storageBucket: "fvcktherules-store.firebasestorage.app",
    messagingSenderId: "382347904485",
    appId: "1:382347904485:web:6715a7b395d44ad07a5b0c"
};
export const GLORIAM_FB = {
    apiKey: "AIzaSyBkssGDiofEbjyrl2ODOIak9qnFGbQTJBE",
    authDomain: "gloriam-store.firebaseapp.com",
    projectId: "gloriam-store",
    storageBucket: "gloriam-store.firebasestorage.app",
    messagingSenderId: "170877114918",
    appId: "1:170877114918:web:561cc1a634a83a937c24e7"
};

export const TOKO = GLORIAM ? {
    panel: 'gloriam', nama: 'Gloriam', firebase: GLORIAM_FB, appAdmin: 'gloriamAdmin', simpan: 'gloriam', situs: 'https://gloriam.id',
    query: '?toko=gloriam',                         // dibaca server pembayaran untuk memilih toko
    kode: () => 'GLRM', contohKode: 'GLRM',          // server memakai awalan ini untuk tahu order milik toko mana
    // Apps Script Gloriam (spreadsheet + email). Kosong = email resi belum dikirim. JANGAN isi dengan alamat milik FvcktheRules.
    gas: '',
    bukti: ['dekjgqu7q', 'gloriam-bukti'], produk: ['dpkmdjfbt', 'gloriam-produk'], galeri: ['dpkmdjfbt', 'gloriam-galeri']
} : {
    panel: 'web', nama: 'FvcktheRules', firebase: FVCK_FB, appAdmin: 'fvckAdminApp', simpan: 'fvck', situs: 'https://fucktherules.my.id',
    query: '',
    kode: p => p || 'FVCK', contohKode: 'FVCK',
    gas: 'https://script.google.com/macros/s/AKfycbypW_Y9MnUwXrC0kePXDn-IkSmYW23a5--sMcjzLBahNcXsq9XXsmP3MSPYYnKBd3x56g/exec',
    bukti: ['dfbxrouwf', 'underline-bukti'], produk: ['dfbxrouwf', 'underline-produk'], galeri: ['dfbxrouwf', 'underline-galeri']
};

/* ---------- Order dari web Gloriam yang lama ----------
   Bentuknya beda: status 'approved', total di `harga`, DP di `dp`, tanpa email dan tanpa ID pesanan.
   Hanya diterjemahkan saat dibaca. Data aslinya di database tidak diubah. */
const angka = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;
const waktu = v => {
    if (v && typeof v.toMillis === 'function') return new Date(v.toMillis()).toISOString();
    if (v && typeof v.seconds === 'number') return new Date(v.seconds * 1000).toISOString();
    const d = new Date(v || 0);
    return isNaN(d) ? new Date(0).toISOString() : (typeof v === 'string' ? v : d.toISOString());
};
export function rapikanOrder(o) {
    const r = { ...o, createdAt: waktu(o.createdAt) };
    r.lama = !o.orderNo && !o.kodePelunasan;
    if (!o.totalAkhir && !o.hargaKaos && o.harga !== undefined) r.totalAkhir = angka(o.harga);
    if (r.lama && typeof o.isPO !== 'boolean') r.isPO = false;
    if (o.status === 'approved') {
        const total = Number(r.totalAkhir || r.hargaKaos || 0), dp = angka(o.dp), cicil = o.tipeBayar === 'dp' && dp > 0 && dp < total;
        r.status = cicil ? 'dp' : 'lunas';
        if (cicil) { r.dpNominal = dp; r.sisaBayar = total - dp; }
    }
    return r;
}
export const rapikanSemua = list => list.map(rapikanOrder).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

/* Pembeli Gloriam: order lama hanya punya nomor WhatsApp, order baru punya email. Orang yang sama digabung lewat nomornya. */
export const nomorWA = v => {
    const d = String(v || '').replace(/\D/g, '');
    return d.startsWith('0') ? '62' + d.slice(1) : d.startsWith('8') ? '62' + d : d;
};
export function pembeliGloriam(orders, customers) {
    const map = {}, emailDariWA = {};
    const kosong = () => ({ email: '', wa: '', nama: '', registered: false, lastLoginAt: null, purchaseCount: 0, totalSpent: 0, orders: [] });
    customers.forEach(c => {
        const k = String(c.email || '').toLowerCase();
        if (k) map[k] = { ...kosong(), email: c.email, uid: c.uid || c.id, nama: c.nama || '', registered: true, registeredAt: c.createdAt, lastLoginAt: c.lastLoginAt || null };
    });
    orders.forEach(o => { const w = nomorWA(o.wa); if (o.email && w) emailDariWA[w] = String(o.email).toLowerCase(); });
    orders.forEach(o => {
        const w = nomorWA(o.wa), k = String(o.email || '').toLowerCase() || emailDariWA[w] || (w ? 'wa:' + w : 'order:' + o.id);
        const m = map[k] = map[k] || kosong();
        m.email = m.email || o.email || ''; m.wa = m.wa || o.wa || ''; m.nama = m.nama || o.nama || '';
        m.purchaseCount++; m.totalSpent += angka(o.totalAkhir); m.orders.push(o);
    });
    return Object.entries(map).map(([k, m]) => ({ ...m, kunci: k })).sort((a, b) => b.purchaseCount - a.purchaseCount);
}

// Label dan isian di halaman ikut nama toko
if (GLORIAM && typeof document !== 'undefined') {
    document.title = 'Admin | Gloriam';
    document.querySelectorAll('.login-logo, .sidebar-logo, .mobile-header-logo').forEach(e => { e.textContent = 'GLORIAM'; });
    const mail = document.getElementById('adminEmail'); if (mail) mail.placeholder = 'email admin Gloriam';
    ['pKode', 'akKode'].forEach(id => { const w = document.getElementById(id + 'Wrap'); if (w) w.style.display = 'none'; });
    const v = document.getElementById('vKode'); if (v) v.placeholder = 'GLORIAMONGKIR';
    document.querySelectorAll('#nav-tema, #mob-tema').forEach(e => { e.style.display = 'none'; });
}
