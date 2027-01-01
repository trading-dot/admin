// Isi halaman gloriam.id/lineup (Bio Instagram > Halaman Link). Tanpa Firebase supaya bisa dites di Node: node --test web-link-data.test.mjs
// Data: settings/halamanLink. BAWAAN sama dengan isi bawaan di lineup/index.html (repo fcktherules), dipakai selama belum pernah disimpan.
export const BAWAAN = {
    profil: { foto: '/icon-192.png', logo: true, nama: 'Gloriam', bio: 'Make a stand with pride.' },
    sosial: [
        { ikon: 'fab fa-instagram', url: 'https://www.instagram.com/gloriam____', tampil: true },
        { ikon: 'fab fa-whatsapp', url: 'https://wa.me/6285725706337', tampil: true }
    ],
    produkTampil: true,
    produk: [
        { judul: 'Sweet Chaos', url: 'https://gloriam.id/sweet-chaos', foto: 'https://res.cloudinary.com/dfbxrouwf/image/upload/v1798796776/nujuupkmdplkhi1czzni.png', ukuran: 3, letak: 38, tampil: true },
        { judul: 'Imortal Terrace', url: 'https://gloriam.id/imortal-terrace', foto: 'https://res.cloudinary.com/dpkmdjfbt/image/upload/v1797842758/mkdlggzbaed9rj8xnlla.jpg', ukuran: 2, letak: 50, tampil: true }
    ],
    link: [
        { ikon: 'fas fa-store', judul: 'Gloriam Website', url: 'https://gloriam.id/', foto: '', tampil: true },
        { ikon: 'fas fa-gamepad', judul: 'Interactive 3D Shopping Experience', url: 'https://game.gloriam.id/', foto: '', tampil: true },
        { ikon: 'fas fa-newspaper', judul: 'Jurnal, Berita, Diskusi', url: 'https://jurnal.gloriam.id/', foto: '', tampil: true },
        { ikon: 'fab fa-whatsapp', judul: 'WhatsApp', url: 'https://wa.me/6285725706337', foto: '', tampil: true },
        { ikon: 'fas fa-podcast', judul: 'WhatsApp Channel', url: 'https://whatsapp.com/channel/0029Vb7jjbj8vd1GK8ZiTz0y', foto: '', tampil: true },
        { ikon: 'fab fa-instagram', judul: 'Instagram @gloriam____', url: 'https://www.instagram.com/gloriam____', foto: '', tampil: true },
        { ikon: 'fab fa-instagram', judul: 'Instagram @gloriam.exe', url: 'https://www.instagram.com/gloriam.exe', foto: '', tampil: true }
    ],
    gaya: { latar: '#111111', motif: true, tombol: '#ffffff', teks: '#111111', bentuk: 'bulat', isi: 'penuh' }
};

// Alamat halaman produk di toko; slug-nya sama dengan slugify() di script.js toko.
export const alamatProduk = nama => 'https://gloriam.id/' + String(nama).toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').trim();

// "tokopedia.com/gloriam" jadi "https://tokopedia.com/gloriam". Yang bukan alamat web, email, atau telepon jadi ''.
export function rapikanUrl(t) {
    t = String(t || '').trim();
    if (/^(https?:\/\/[^\s/]+\.|mailto:\S+@|tel:\+?\d)\S+$/i.test(t)) return t;
    return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(t) ? 'https://' + t : '';
}

// Data dari database dilengkapi dengan bawaan, jadi dokumen lama atau kurang lengkap tetap bisa dibuka.
export function lengkapi(d) {
    d = structuredClone(d || BAWAAN);
    const daftar = k => Array.isArray(d[k]) ? d[k] : structuredClone(BAWAAN[k]);
    return { profil: { ...BAWAAN.profil, ...d.profil }, sosial: daftar('sosial'), produkTampil: d.produkTampil !== false, produk: daftar('produk'), link: daftar('link'), gaya: { ...BAWAAN.gaya, ...d.gaya } };
}

// Hasil: { data, salah: [bagian, nomor, kolom, pesan] atau null }. Yang disembunyikan juga diperiksa, supaya tidak rusak saat ditampilkan lagi.
export function periksa(d) {
    d = structuredClone(d);
    let salah = null;
    const tolak = (...s) => { salah = salah || s; };
    for (const bagian of ['produk', 'link', 'sosial']) d[bagian].forEach((x, i) => {
        if (bagian !== 'sosial') { x.judul = String(x.judul || '').trim(); if (!x.judul) tolak(bagian, i, 'judul', 'Judul belum diisi.'); }
        if (x.kepala) return;
        x.url = rapikanUrl(x.url);
        if (!x.url) tolak(bagian, i, 'url', `Alamat ${x.judul ? '"' + x.judul + '"' : 'link'} belum benar. Contoh: https://gloriam.id`);
        if (bagian === 'produk' && !x.foto) tolak(bagian, i, 'foto', `Foto "${x.judul}" belum ada.`);
    });
    if (!d.profil.logo && !d.profil.nama.trim()) tolak('profil', null, 'nama', 'Nama belum diisi.');
    return { data: d, salah };
}
