// [AI] prompt: "Buat tests/fifo/hitung.test.ts untuk menguji logika alokasi FIFO (batch tunggal, lintas batch, presisi 3 desimal, stok kurang, dan berat tidak valid)."

import { describe, expect, it } from 'vitest';
import { ErrorValidasi, StokTidakCukupError } from '@/lib/errors';
import { bulatkanBerat, hitungAlokasiFifo } from '@/modules/fifo/hitung';

describe('Pengujian Logika Alokasi FIFO (hitungAlokasiFifo)', () => {
  it('mengalokasikan dari satu batch tanpa menghabiskan seluruh stok', () => {
    const hasil = hitungAlokasiFifo([{ idBatch: 1, sisaKg: 10 }], 3.5);

    expect(hasil).toEqual([
      {
        idBatch: 1,
        jumlahKeluarKg: 3.5,
        sisaBaruKg: 6.5,
        statusBaru: 'Tersedia',
      },
    ]);
  });

  it('mengubah status batch menjadi Habis jika sisa tepat 0', () => {
    const hasil = hitungAlokasiFifo([{ idBatch: 2, sisaKg: 5 }], 5);

    expect(hasil).toEqual([
      {
        idBatch: 2,
        jumlahKeluarKg: 5,
        sisaBaruKg: 0,
        statusBaru: 'Habis',
      },
    ]);
  });

  it('menguras batch tertua lalu mengambil kekurangannya dari batch berikutnya (FIFO)', () => {
    const hasil = hitungAlokasiFifo(
      [
        { idBatch: 1, sisaKg: 10.5 },
        { idBatch: 8, sisaKg: 40 },
        { idBatch: 12, sisaKg: 20 },
      ],
      12
    );

    expect(hasil).toEqual([
      {
        idBatch: 1,
        jumlahKeluarKg: 10.5,
        sisaBaruKg: 0,
        statusBaru: 'Habis',
      },
      {
        idBatch: 8,
        jumlahKeluarKg: 1.5,
        sisaBaruKg: 38.5,
        statusBaru: 'Tersedia',
      },
    ]);
  });

  it('menjaga presisi 3 desimal tanpa error floating point', () => {
    const hasil = hitungAlokasiFifo([{ idBatch: 3, sisaKg: 0.3 }], 0.1);
    expect(hasil[0].sisaBaruKg).toBe(0.2);
    expect(bulatkanBerat(0.1 + 0.2)).toBe(0.3);
  });

  it('melewati batch yang sisanya 0 atau negatif', () => {
    const hasil = hitungAlokasiFifo(
      [
        { idBatch: 1, sisaKg: 0 },
        { idBatch: 2, sisaKg: 4 },
      ],
      2.5
    );

    expect(hasil).toEqual([
      {
        idBatch: 2,
        jumlahKeluarKg: 2.5,
        sisaBaruKg: 1.5,
        statusBaru: 'Tersedia',
      },
    ]);
  });

  it('melempar StokTidakCukupError jika total stok seluruh batch kurang dari permintaan', () => {
    expect(() =>
      hitungAlokasiFifo(
        [
          { idBatch: 1, sisaKg: 2 },
          { idBatch: 2, sisaKg: 3 },
        ],
        5.5
      )
    ).toThrow(StokTidakCukupError);
  });

  it('melempar StokTidakCukupError jika daftar batch kosong', () => {
    expect(() => hitungAlokasiFifo([], 1)).toThrow(StokTidakCukupError);
  });

  it('melempar ErrorValidasi jika berat permintaan <= 0', () => {
    expect(() => hitungAlokasiFifo([{ idBatch: 1, sisaKg: 5 }], 0)).toThrow(
      ErrorValidasi
    );
    expect(() => hitungAlokasiFifo([{ idBatch: 1, sisaKg: 5 }], -2)).toThrow(
      ErrorValidasi
    );
  });
});
