/* Data CONTOH untuk pemakaian-data.test.mjs dan uji tampilan. Tidak dipakai halamannya. Semua angka di sini karangan, bukan angka asli. */
export const contoh = (now, tersambung = true) => {
  const h = new Date(now).toISOString().slice(0, 10), ya = { status: "ok" }, belum = { status: "belum" }, hp = new Date(now).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  return {
    ai: { waktu: now - 6e4,
      cloudflare: tersambung ? { ...ya, akun: {
        toko: { ...ya, permintaan: 16400, perWorker: [["fvck-wall", 9100], ["fvck-coba-foto", 4200]], neuron: 8200, perModel: [["flux-contoh", 60, 7900], ["gemma-contoh", 44, 300]], d1Baca: 21000, d1Tulis: 450, kvBaca: 880, kvTulis: 640, doMinta: 5150, doJalan: 13, doBaca: 722000, doTulis: 1930, menitRakit: 120 },
        wfactory: { ...ya, permintaan: 730, perWorker: [], neuron: 0, perModel: [], d1Baca: 0, d1Tulis: 0, kvBaca: 0, kvTulis: 0, doMinta: 0, doJalan: 0, doBaca: 0, doTulis: 0, menitRakit: 3 },
        kota: { ...ya, permintaan: 1210, perWorker: [], neuron: 0, perModel: [] } } } : belum,
      ai: { ...ya, isi: { gemini: { n: 64, gagal: 5, waktu: now }, cfai: { n: 12, gagal: 0, waktu: now }, groq: { n: 21, gagal: 0, waktu: now, info: { batas: 1000, sisa: 979, pulih: "1m26s", waktu: now - 18e5 } }, bansos: { n: 9, gagal: 1, waktu: now } } },
      coba: { ...ya, neuron: 7900 },
      firestore: tersambung ? { toko: { ...ya, projek: "x", baca: 18300, tulis: 610, hapus: 4 }, keuangan: { ...ya, projek: "x", baca: 420, tulis: 12, hapus: 0 }, jurnal: { ...ya, baca: 5200, tulis: 90, hapus: 0 }, kota: { ...ya, baca: 1900, tulis: 340, hapus: 0 } } : { toko: { status: "ditolak" }, keuangan: { status: "ditolak" }, jurnal: { status: "ditolak" }, kota: { status: "ditolak" } },
      emailSa: "contoh@contoh.iam.gserviceaccount.com",
      anggaran: { ...ya, terpakai: 38, batas: 120 } },
    kirim: { bulan: h.slice(0, 7), n: 312, awal: 40, sejak: new Date(now - 6 * 864e5).toISOString(), waktu: now, diambil: now - 6e4, saldo: 150000 },
    github: { waktu: now - 6e5, repo: { fcktherules: 520, prediksi: 240, jurnal: 61, city: 9 } },
    bola: { waktu: now - 6e5, usage: { date: h, keys: { a: { used: 20, remaining: 80 } } }, tavily: { month: h.slice(0, 7), keys: { a: { used: 480 } } }, gemini: { date: hp, n: 38, gagal: 2, waktu: now - 36e5 } },
    jurnal: tersambung ? { day: hp, n: 12, failed: 1, at: now - 72e5 } : null, email: tersambung ? { sisa: 91, waktu: now } : null
  };
};
