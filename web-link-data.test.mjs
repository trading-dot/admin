// node --test web-link-data.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAWAAN, alamatProduk, rapikanUrl, lengkapi, periksa } from './web-link-data.js';

test('alamat dirapikan, yang berbahaya atau bukan alamat ditolak', () => {
    assert.equal(rapikanUrl(' tokopedia.com/gloriam?a=1 '), 'https://tokopedia.com/gloriam?a=1');
    for (const u of ['https://wa.me/62857', 'mailto:a@b.id', 'tel:+62857', 'HTTPS://gloriam.id']) assert.equal(rapikanUrl(u), u);
    for (const u of ['', 'javascript:alert(1)', 'data:text/html,x', 'toko', 'dua kata.com', 'https://', '0857 1234', '//jahat.com']) assert.equal(rapikanUrl(u), '', u);
});
test('alamat produk sama dengan di toko', () => { assert.equal(alamatProduk('City series #1- Sleman'), 'https://gloriam.id/city-series-1--sleman'); });
test('isi bawaan lolos periksa dan tidak ikut berubah', () => {
    const d = lengkapi(null); assert.equal(periksa(d).salah, null); d.link[0].judul = 'x'; d.gaya.latar = '#fff';
    assert.equal(BAWAAN.link[0].judul, 'Gloriam Website'); assert.equal(BAWAAN.gaya.latar, '#111111');
});
test('dokumen kurang lengkap dilengkapi, daftar yang sengaja dikosongkan tetap kosong', () => {
    const d = lengkapi({ link: [], gaya: { latar: '#ff0000' } });
    assert.deepEqual(d.link, []); assert.equal(d.gaya.latar, '#ff0000'); assert.equal(d.gaya.bentuk, 'bulat'); assert.equal(d.produk.length, 2);
});
test('kesalahan pertama dilaporkan dengan letaknya', () => {
    const d = lengkapi({ produk: [{ judul: 'A', url: 'gloriam.id/a', foto: '' }], link: [{ judul: 'Toko', kepala: true }, { judul: 'B', url: 'x' }] });
    assert.deepEqual(periksa(d).salah.slice(0, 3), ['produk', 0, 'foto']);
    d.produk = []; assert.deepEqual(periksa(d).salah.slice(0, 3), ['link', 1, 'url']);
});
