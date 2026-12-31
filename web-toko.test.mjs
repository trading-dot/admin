// node --test web-toko.test.mjs   (data contoh, bukan data pelanggan)
import test from 'node:test';
import assert from 'node:assert/strict';
import { rapikanOrder, rapikanSemua, pembeliGloriam, nomorWA, TOKO, GLORIAM } from './web-toko.js';

const lama = (x) => ({ id: 'a', nama: 'Contoh', wa: '0812-0000-0001', alamat: 'x', produk: 'Kaos', harga: 'Rp 135.000', tipeBayar: 'lunas', dp: '', status: 'pending', createdAt: '2026-05-01T00:00:00.000Z', ...x });

test('tanpa ?toko=gloriam tetap toko FvcktheRules', () => {
    assert.equal(GLORIAM, false);
    assert.equal(TOKO.firebase.projectId, 'fvcktherules-store');
    assert.equal(TOKO.kode(''), 'FVCK'); assert.equal(TOKO.kode('SC'), 'SC');
});
test('order lama approved + lunas', () => {
    const o = rapikanOrder(lama({ status: 'approved' }));
    assert.equal(o.status, 'lunas'); assert.equal(o.totalAkhir, 135000); assert.equal(o.lama, true); assert.equal(o.isPO, false);
});
test('order lama approved + DP', () => {
    const o = rapikanOrder(lama({ status: 'approved', tipeBayar: 'dp', dp: '60000', harga: 135000 }));
    assert.equal(o.status, 'dp'); assert.equal(o.dpNominal, 60000); assert.equal(o.sisaBayar, 75000);
});
test('pending dan ditolak tidak berubah, data asli tidak diubah', () => {
    const asli = lama({ status: 'rejected' }), salinan = structuredClone(asli);
    assert.equal(rapikanOrder(asli).status, 'rejected'); assert.equal(rapikanOrder(lama()).status, 'pending'); assert.deepEqual(asli, salinan);
});
test('harga diedit admin: status approved tetap terbaca', () => {
    const o = rapikanOrder(lama({ status: 'approved', totalAkhir: 150000, hargaKaos: 135000 }));
    assert.equal(o.status, 'lunas'); assert.equal(o.totalAkhir, 150000);
});
test('order baru tidak ditandai lama', () => {
    const o = rapikanOrder({ id: 'b', orderNo: 'KAOS-3112-ABC', kodePelunasan: 'GLRM-ABCDEF', totalAkhir: 147000, isPO: true, status: 'lunas', createdAt: '2026-12-31T00:00:00.000Z' });
    assert.equal(o.lama, false); assert.equal(o.isPO, true);
});
test('tidak ada order yang hilang, termasuk yang tanpa createdAt; terbaru di atas', () => {
    const l = rapikanSemua([lama({ id: '1', createdAt: undefined }), lama({ id: '2' }), lama({ id: '3', createdAt: { seconds: 1798675200 } })]);
    assert.deepEqual(l.map(o => o.id), ['3', '2', '1']);
});
test('pembeli digabung lewat nomor WhatsApp dan email, jumlah order utuh', () => {
    const orders = rapikanSemua([lama({ id: '1' }), lama({ id: '2', wa: '+62 812 0000 0001' }), lama({ id: '3', wa: '', nama: 'Tanpa WA' }),
        { id: '4', email: 'A@contoh.id', wa: '62812 0000 0001', totalAkhir: 100000, orderNo: 'x', kodePelunasan: 'GLRM-AAAAAA', status: 'lunas', createdAt: '2026-12-31' }]);
    const p = pembeliGloriam(orders, [{ id: 'u', email: 'a@contoh.id' }, { id: 'v', email: 'b@contoh.id' }]);
    assert.equal(p.reduce((a, c) => a + c.purchaseCount, 0), orders.length);
    assert.equal(p[0].purchaseCount, 3); assert.equal(p[0].registered, true); assert.equal(p[0].totalSpent, 370000);
    assert.equal(p.length, 3);
});
test('nomor WhatsApp', () => { assert.equal(nomorWA('0812-1'), '628121'); assert.equal(nomorWA('812 1'), '628121'); assert.equal(nomorWA('+62 812 1'), '628121'); });
