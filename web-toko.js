/* Pengaturan toko untuk panel admin. Semua kunci di sini kunci web publik.
   Sejak FvcktheRules dan Gloriam digabung hanya ada satu toko: Gloriam, memakai database fvcktherules-store.
   Data dari database lama gloriam-store disalin ke sana oleh payment-worker/salin.js (repo fcktherules). */
export const TOKO = {
    nama: 'Gloriam', situs: 'https://gloriam.id', appAdmin: 'fvckAdminApp', simpan: 'fvck',
    firebase: {
        apiKey: "AIzaSyCVL_C4opQiKC6fNG_Rw4l-519rQZICH58",
        authDomain: "fvcktherules-store.firebaseapp.com",
        projectId: "fvcktherules-store",
        storageBucket: "fvcktherules-store.firebasestorage.app",
        messagingSenderId: "382347904485",
        appId: "1:382347904485:web:6715a7b395d44ad07a5b0c"
    },
    kode: p => p || 'GLRM',
    gas: 'https://script.google.com/macros/s/AKfycbypW_Y9MnUwXrC0kePXDn-IkSmYW23a5--sMcjzLBahNcXsq9XXsmP3MSPYYnKBd3x56g/exec',
    bukti: ['dfbxrouwf', 'underline-bukti'], produk: ['dfbxrouwf', 'underline-produk'], galeri: ['dfbxrouwf', 'underline-galeri']
};

const angka = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;
/* Daftar pembeli: order dari web Gloriam lama hanya punya nomor WhatsApp, order lain punya email. Orang yang sama digabung lewat nomornya. */
export const nomorWA = v => {
    const d = String(v || '').replace(/\D/g, '');
    return d.startsWith('0') ? '62' + d.slice(1) : d.startsWith('8') ? '62' + d : d;
};
export function daftarPembeli(orders, customers) {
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
