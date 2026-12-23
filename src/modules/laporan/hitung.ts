// [AI] prompt: "Buat fungsi murni utilitas tanggal, pembulatan, persentase, dan agregasi ringkasan laporan penjualan."
import type { RingkasanPenjualan } from './types';

export interface AgregatChannel {
  totalTransaksi: number;
  totalPendapatan: number;
  totalTunai: number;
  totalQris: number;
  totalBeratKg: number;
  tambahanNominal?: number;
}

export function bulatkan2(nilai: number): number {
  return Math.round((nilai + Number.EPSILON) * 100) / 100;
}

export function bulatkan3(nilai: number): number {
  return Math.round((nilai + Number.EPSILON) * 1000) / 1000;
}

export function validasiTanggalYmd(tanggal: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return false;
  const [y, m, d] = tanggal.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const utc = new Date(Date.UTC(y, m - 1, d));
  return (
    utc.getUTCFullYear() === y &&
    utc.getUTCMonth() === m - 1 &&
    utc.getUTCDate() === d
  );
}

export function validasiBulanYm(bulan: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(bulan);
}

export function dapatkanHariIniJakarta(offsetHari = 0): string {
  const target = new Date(Date.now() + offsetHari * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(target);
}

export function dapatkanBulanIniJakarta(offsetBulan = 0): string {
  const hariIni = dapatkanHariIniJakarta(0);
  return geserBulanYm(hariIni.slice(0, 7), offsetBulan);
}

export function geserTanggalYmd(tanggal: string, deltaHari: number): string {
  if (!validasiTanggalYmd(tanggal)) return dapatkanHariIniJakarta(0);
  const [y, m, d] = tanggal.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaHari));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function geserBulanYm(bulan: string, deltaBulan: number): string {
  if (!validasiBulanYm(bulan)) return dapatkanHariIniJakarta(0).slice(0, 7);
  const [y, m] = bulan.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1 + deltaBulan, 1));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export function formatLabelTanggalId(tanggal: string): string {
  if (!validasiTanggalYmd(tanggal)) return tanggal;
  const [y, m, d] = tanggal.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatLabelBulanId(bulan: string): string {
  if (!validasiBulanYm(bulan)) return bulan;
  const [y, m] = bulan.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export function hitungPersentase(bagian: number, total: number): number {
  if (total <= 0 || bagian <= 0) return 0;
  return Math.min(100, Math.round((bagian / total) * 1000) / 10);
}

// [AI] prompt: "Gabungkan metrik penjualan Kasir dan Pesanan Online menjadi satu RingkasanPenjualan."
export function bangunRingkasanGabungan(
  kasir: AgregatChannel,
  online: AgregatChannel
): RingkasanPenjualan {
  return {
    totalPendapatan: bulatkan2(kasir.totalPendapatan + online.totalPendapatan),
    pendapatanKasir: bulatkan2(kasir.totalPendapatan),
    pendapatanOnline: bulatkan2(online.totalPendapatan),
    totalTransaksiKasir: kasir.totalTransaksi,
    totalPesananOnline: online.totalTransaksi,
    totalTransaksi: kasir.totalTransaksi + online.totalTransaksi,
    totalBeratKg: bulatkan3(kasir.totalBeratKg + online.totalBeratKg),
    totalDiskon: bulatkan2(kasir.tambahanNominal ?? 0),
    totalBiayaAntar: bulatkan2(online.tambahanNominal ?? 0),
    pendapatanTunai: bulatkan2(kasir.totalTunai + online.totalTunai),
    pendapatanQris: bulatkan2(kasir.totalQris + online.totalQris),
  };
}
