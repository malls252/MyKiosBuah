// [AI] prompt: "Buat tests/pesanan/pesanan.test.ts untuk menguji validasi skema Zod dan fungsi perhitungan biaya antar serta total pesanan."
import { describe, expect, it } from 'vitest';
import {
  BATAS_GRATIS_ONGKIR,
  TARIF_ANTAR_STANDAR,
  hitungBiayaAntar,
  hitungRingkasanPesanan,
  hitungSubtotalItemPesanan,
} from '@/modules/pesanan/hitung';
import {
  skemaBuatPesanan,
  skemaUbahStatusPesanan,
  skemaUpdateLokasiKurir,
} from '@/modules/pesanan/schema';
import {
  KOORDINAT_KIOS,
  estimasiMenitAntar,
  hitungJarakKm,
} from '@/modules/pesanan/lib/lokasi';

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

  it('menerima koordinat tujuanLat/tujuanLng dan validasi lokasi kurir live', () => {
    const okOrder = skemaBuatPesanan.safeParse({
      item: [{ idBuah: 1, beratKg: 1.5 }],
      metodePengiriman: 'Diantar',
      alamatKirim: 'Jl. Panglima Sudirman No. 21, Kota Pasuruan',
      tujuanLat: -7.651,
      tujuanLng: 112.912,
      metodeBayar: 'Tunai',
    });
    expect(okOrder.success).toBe(true);

    const invalidLat = skemaBuatPesanan.safeParse({
      item: [{ idBuah: 1, beratKg: 1 }],
      metodePengiriman: 'Diantar',
      alamatKirim: 'Jl. Panglima Sudirman No. 21, Kota Pasuruan',
      tujuanLat: 120,
      tujuanLng: 112.9,
      metodeBayar: 'Tunai',
    });
    expect(invalidLat.success).toBe(false);

    expect(skemaUpdateLokasiKurir.safeParse({ lat: -7.648, lng: 112.909 }).success).toBe(true);
    expect(skemaUpdateLokasiKurir.safeParse({ lat: -95, lng: 112.909 }).success).toBe(false);
    expect(skemaUpdateLokasiKurir.safeParse({ lat: -7.648, lng: 200 }).success).toBe(false);
  });
});

describe('Kalkulasi Jarak & Estimasi Lokasi Pengantaran (lokasi.ts)', () => {
  it('menghitung jarak 0 km untuk titik yang sama dengan estimasi minimum 2 menit', () => {
    const jarak = hitungJarakKm(KOORDINAT_KIOS, KOORDINAT_KIOS);
    expect(jarak).toBe(0);
    expect(estimasiMenitAntar(jarak)).toBe(2);
  });

  it('menghitung jarak dan estimasi waktu tempuh yang wajar di Pasuruan', () => {
    const tujuan = { lat: -7.672, lng: 112.921 };
    const jarak = hitungJarakKm(KOORDINAT_KIOS, tujuan);
    expect(jarak).toBeGreaterThan(2);
    expect(jarak).toBeLessThan(6);
    expect(estimasiMenitAntar(jarak)).toBeGreaterThanOrEqual(7);
  });
});
