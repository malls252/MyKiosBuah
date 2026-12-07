// [AI] prompt: "Buat tests/stok/schema.test.ts untuk menguji validasi Zod skemaBuatStokMasuk dan kalkulasi hitungTotalBiayaStokMasuk."

import { describe, expect, it } from 'vitest';
import { skemaBuatStokMasuk } from '@/modules/stok/schema';
import { hitungTotalBiayaStokMasuk } from '@/modules/stok/service';

describe('Pengujian Validasi Skema Stok Masuk', () => {
  it('menerima payload stok masuk valid dengan beberapa item dan catatan', () => {
    const hasil = skemaBuatStokMasuk.safeParse({
      catatan: 'Kiriman pagi dari pemasok Batu',
      items: [
        { idBuah: 1, jumlahMasukKg: 15.5, hargaBeliPerKg: 21000 },
        { idBuah: 2, jumlahMasukKg: 10, hargaBeliPerKg: null },
      ],
    });

    expect(hasil.success).toBe(true);
  });

  it('menolak payload jika daftar items kosong', () => {
    const hasil = skemaBuatStokMasuk.safeParse({
      catatan: 'Kosong',
      items: [],
    });

    expect(hasil.success).toBe(false);
  });

  it('menolak jumlahMasukKg bernilai 0 atau negatif', () => {
    const nol = skemaBuatStokMasuk.safeParse({
      items: [{ idBuah: 1, jumlahMasukKg: 0 }],
    });
    const negatif = skemaBuatStokMasuk.safeParse({
      items: [{ idBuah: 1, jumlahMasukKg: -5 }],
    });

    expect(nol.success).toBe(false);
    expect(negatif.success).toBe(false);
  });

  it('menolak jumlahMasukKg melebihi batas maksimal 100.000 kg', () => {
    const hasil = skemaBuatStokMasuk.safeParse({
      items: [{ idBuah: 1, jumlahMasukKg: 100001 }],
    });

    expect(hasil.success).toBe(false);
  });

  it('menolak hargaBeliPerKg bernilai negatif', () => {
    const hasil = skemaBuatStokMasuk.safeParse({
      items: [{ idBuah: 1, jumlahMasukKg: 10, hargaBeliPerKg: -1000 }],
    });

    expect(hasil.success).toBe(false);
  });

  it('menolak catatan melebihi 255 karakter', () => {
    const hasil = skemaBuatStokMasuk.safeParse({
      catatan: 'a'.repeat(256),
      items: [{ idBuah: 1, jumlahMasukKg: 5 }],
    });

    expect(hasil.success).toBe(false);
  });

  it('menolak idBuah bukan bilangan bulat positif', () => {
    const hasil = skemaBuatStokMasuk.safeParse({
      items: [{ idBuah: 1.5, jumlahMasukKg: 5 }],
    });

    expect(hasil.success).toBe(false);
  });
});

describe('Pengujian Kalkulasi Total Biaya Stok Masuk', () => {
  it('menghitung total biaya dari item yang memiliki hargaBeliPerKg', () => {
    const total = hitungTotalBiayaStokMasuk([
      { jumlahMasukKg: 14, hargaBeliPerKg: 21000 },
      { jumlahMasukKg: 10, hargaBeliPerKg: 18000 },
    ]);

    expect(total).toBe(474000);
  });

  it('mengembalikan null jika tidak ada item yang mengisi hargaBeliPerKg', () => {
    const total = hitungTotalBiayaStokMasuk([
      { jumlahMasukKg: 14, hargaBeliPerKg: null },
      { jumlahMasukKg: 10 },
    ]);

    expect(total).toBeNull();
  });
});
