// [AI] prompt: "Buat tests/laporan/laporan.test.ts untuk menguji validasi skema query laporan dan fungsi perhitungan/tanggal modul laporan penjualan."
import { describe, expect, it } from 'vitest';
import {
  bangunRingkasanGabungan,
  formatLabelBulanId,
  formatLabelTanggalId,
  geserBulanYm,
  geserTanggalYmd,
  hitungPersentase,
  validasiBulanYm,
  validasiTanggalYmd,
} from '@/modules/laporan/hitung';
import { skemaQueryLaporan } from '@/modules/laporan/schema';

describe('Utilitas & Kalkulasi Laporan Penjualan (hitung.ts)', () => {
  it('memvalidasi tanggal YYYY-MM-DD termasuk tahun kabisat dan tanggal tidak valid', () => {
    expect(validasiTanggalYmd('2026-12-23')).toBe(true);
    expect(validasiTanggalYmd('2024-02-29')).toBe(true);
    expect(validasiTanggalYmd('2026-02-29')).toBe(false);
    expect(validasiTanggalYmd('2026-02-30')).toBe(false);
    expect(validasiTanggalYmd('2026-13-01')).toBe(false);
    expect(validasiTanggalYmd('23-12-2026')).toBe(false);
  });

  it('memvalidasi bulan YYYY-MM dengan benar', () => {
    expect(validasiBulanYm('2026-01')).toBe(true);
    expect(validasiBulanYm('2026-12')).toBe(true);
    expect(validasiBulanYm('2026-00')).toBe(false);
    expect(validasiBulanYm('2026-13')).toBe(false);
    expect(validasiBulanYm('2026-1')).toBe(false);
  });

  it('menggeser tanggal dan bulan melintasi batas bulan dan tahun', () => {
    expect(geserTanggalYmd('2026-12-31', 1)).toBe('2027-01-01');
    expect(geserTanggalYmd('2026-03-01', -1)).toBe('2026-02-28');
    expect(geserBulanYm('2026-12', 1)).toBe('2027-01');
    expect(geserBulanYm('2026-01', -1)).toBe('2025-12');
  });

  it('memformat label tanggal dan bulan Indonesia dengan tepat', () => {
    expect(formatLabelBulanId('2026-12')).toContain('2026');
    expect(formatLabelTanggalId('2026-12-23')).toContain('2026');
  });

  it('menghitung persentase dengan aman terhadap pembagi nol', () => {
    expect(hitungPersentase(0, 0)).toBe(0);
    expect(hitungPersentase(50000, 200000)).toBe(25);
    expect(hitungPersentase(1, 3)).toBe(33.3);
  });

  it('menggabungkan ringkasan Kasir dan Pesanan Online secara presisi', () => {
    const ringkasan = bangunRingkasanGabungan(
      {
        totalTransaksi: 6,
        totalPendapatan: 829000,
        totalTunai: 580000,
        totalQris: 249000,
        totalBeratKg: 35.2,
        tambahanNominal: 7500,
      },
      {
        totalTransaksi: 5,
        totalPendapatan: 547000,
        totalTunai: 181000,
        totalQris: 366000,
        totalBeratKg: 21.8,
        tambahanNominal: 30000,
      }
    );

    expect(ringkasan.totalPendapatan).toBe(1376000);
    expect(ringkasan.pendapatanKasir).toBe(829000);
    expect(ringkasan.pendapatanOnline).toBe(547000);
    expect(ringkasan.totalTransaksiKasir).toBe(6);
    expect(ringkasan.totalPesananOnline).toBe(5);
    expect(ringkasan.totalTransaksi).toBe(11);
    expect(ringkasan.totalBeratKg).toBe(57);
    expect(ringkasan.totalDiskon).toBe(7500);
    expect(ringkasan.totalBiayaAntar).toBe(30000);
    expect(ringkasan.pendapatanTunai).toBe(761000);
    expect(ringkasan.pendapatanQris).toBe(615000);
  });
});

describe('Validasi Skema Query Laporan (schema.ts)', () => {
  it('menerima default harian tanpa parameter dan mode bulanan valid', () => {
    const def = skemaQueryLaporan.safeParse({});
    expect(def.success).toBe(true);
    if (def.success) {
      expect(def.data.mode).toBe('harian');
    }

    const harian = skemaQueryLaporan.safeParse({
      mode: 'harian',
      tanggal: '2026-10-22',
    });
    expect(harian.success).toBe(true);

    const bulanan = skemaQueryLaporan.safeParse({
      mode: 'bulanan',
      bulan: '2026-10',
    });
    expect(bulanan.success).toBe(true);
  });

  it('menolak mode, tanggal, atau bulan yang tidak valid', () => {
    expect(skemaQueryLaporan.safeParse({ mode: 'tahunan' }).success).toBe(false);
    expect(
      skemaQueryLaporan.safeParse({ mode: 'harian', tanggal: '2026-02-31' }).success
    ).toBe(false);
    expect(
      skemaQueryLaporan.safeParse({ mode: 'bulanan', bulan: '2026-99' }).success
    ).toBe(false);
  });
});
