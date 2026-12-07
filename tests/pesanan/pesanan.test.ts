// [AI] prompt: "Buat tests/pesanan/pesanan.test.ts untuk menguji validasi skema Zod dan fungsi perhitungan biaya antar serta total pesanan."
import { describe, expect, it } from 'vitest';
import {
  BATAS_GRATIS_ONGKIR,
  TARIF_ANTAR_STANDAR,
  hitungBiayaAntar,
  hitungRingkasanPesanan,
  hitungSubtotalItemPesanan,
} from '@/modules/pesanan/hitung';
import { skemaBuatPesanan, skemaUbahStatusPesanan } from '@/modules/pesanan/schema';

describe('Perhitungan Pesanan Online (hitung.ts)', () => {
  it('menghitung subtotal item dengan benar termasuk pecahan floating point', () => {
    expect(hitungSubtotalItemPesanan(2.5, 28000)).toBe(70000);
    expect(hitungSubtotalItemPesanan(0.3, 10000)).toBe(3000);
    expect(hitungSubtotalItemPesanan(0.001, 10000)).toBe(10);
  });

  it('menolak berat <= 0 atau harga negatif', () => {
    expect(() => hitungSubtotalItemPesanan(0, 28000)).toThrow();
    expect(() => hitungSubtotalItemPesanan(-1, 28000)).toThrow();
    expect(() => hitungSubtotalItemPesanan(1, -5000)).toThrow();
  });

  it('menghitung biaya antar 0 untuk Ambil di Kios dan gratis ongkir >= Rp100.000', () => {
    expect(hitungBiayaAntar('Ambil di Kios', 50000)).toBe(0);
    expect(hitungBiayaAntar('Diantar', 50000)).toBe(TARIF_ANTAR_STANDAR);
    expect(hitungBiayaAntar('Diantar', BATAS_GRATIS_ONGKIR)).toBe(0);
  });

  it('menghitung ringkasan pesanan multi-item secara akurat', () => {
    const hasil = hitungRingkasanPesanan(
      [
        { beratKg: 1.5, hargaSatuan: 28000 },
        { beratKg: 1, hargaSatuan: 25000 },
      ],
      'Diantar'
    );
    expect(hasil.subtotalPerItem).toEqual([42000, 25000]);
    expect(hasil.subtotalProduk).toBe(67000);
    expect(hasil.biayaAntar).toBe(TARIF_ANTAR_STANDAR);
    expect(hasil.totalPesanan).toBe(77000);
  });
});

describe('Validasi Skema Pesanan (schema.ts)', () => {
  it('menerima pesanan Diantar yang valid dengan alamat minimal 10 karakter', () => {
    const res = skemaBuatPesanan.safeParse({
      item: [{ idBuah: 1, beratKg: 2 }],
      metodePengiriman: 'Diantar',
      alamatKirim: 'Jl. Panglima Sudirman No. 15, Pasuruan',
      metodeBayar: 'QRIS',
    });
    expect(res.success).toBe(true);
  });

  it('menolak pesanan Diantar tanpa alamat yang memadai', () => {
    const res = skemaBuatPesanan.safeParse({
      item: [{ idBuah: 1, beratKg: 1 }],
      metodePengiriman: 'Diantar',
      alamatKirim: 'Pendek',
      metodeBayar: 'Tunai',
    });
    expect(res.success).toBe(false);
  });

  it('menerima pesanan Ambil di Kios tanpa alamat', () => {
    const res = skemaBuatPesanan.safeParse({
      item: [{ idBuah: 2, beratKg: 1.5 }],
      metodePengiriman: 'Ambil di Kios',
      metodeBayar: 'Tunai',
    });
    expect(res.success).toBe(true);
  });

  it('menolak keranjang kosong dan idBuah duplikat', () => {
    const kosong = skemaBuatPesanan.safeParse({
      item: [],
      metodePengiriman: 'Ambil di Kios',
      metodeBayar: 'Tunai',
    });
    expect(kosong.success).toBe(false);

    const duplikat = skemaBuatPesanan.safeParse({
      item: [
        { idBuah: 1, beratKg: 1 },
        { idBuah: 1, beratKg: 2 },
      ],
      metodePengiriman: 'Ambil di Kios',
      metodeBayar: 'Tunai',
    });
    expect(duplikat.success).toBe(false);
  });

  it('memvalidasi status pesanan pada skemaUbahStatusPesanan', () => {
    expect(skemaUbahStatusPesanan.safeParse({ statusPesanan: 'Sedang Diantar' }).success).toBe(true);
    expect(skemaUbahStatusPesanan.safeParse({ statusPesanan: 'Dibatalkan' }).success).toBe(false);
  });
});
