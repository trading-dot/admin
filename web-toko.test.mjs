// node --test web-toko.test.mjs   (data contoh, bukan data pelanggan)
import test from 'node:test';
import assert from 'node:assert/strict';
import { daftarPembeli, nomorWA, TOKO } from './web-toko.js';

test('pembeli digabung lewat nomor WhatsApp dan email, jumlah order utuh', () => {
    const lama = x => ({ nama: 'Contoh', wa: '0812-0000-0001', totalAkhir: 135000, lama: true, ...x });
    const orders = [lama({ id: '1' }), lama({ id: '2', wa: '+62 812 0000 0001' }), lama({ id: '3', wa: '', nama: 'Tanpa WA' }),
        { id: '4', email: 'A@contoh.id', wa: '62812 0000 0001', totalAkhir: 100000 }];
    const p = daftarPembeli(orders, [{ id: 'u', email: 'a@contoh.id' }, { id: 'v', email: 'b@contoh.id' }]);
    assert.equal(p.reduce((a, c) => a + c.purchaseCount, 0), orders.length);
    assert.equal(p[0].purchaseCount, 3); assert.equal(p[0].registered, true); assert.equal(p[0].totalSpent, 370000);
    assert.equal(p.length, 3);
});
test('awalan ID pesanan', () => { assert.equal(TOKO.kode(''), 'GLRM'); assert.equal(TOKO.kode('SC'), 'SC'); });
test('nomor WhatsApp', () => { assert.equal(nomorWA('0812-1'), '628121'); assert.equal(nomorWA('812 1'), '628121'); assert.equal(nomorWA('+62 812 1'), '628121'); });
