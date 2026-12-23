// [AI] prompt: "Buat tipe TypeScript modul Laporan Penjualan harian dan bulanan pada src/modules/laporan/types.ts."

export type ModeLaporan = 'harian' | 'bulanan';

export interface RingkasanPenjualan {
  totalPendapatan: number;
  pendapatanKasir: number;
  pendapatanOnline: number;
  totalTransaksiKasir: number;
  totalPesananOnline: number;
  totalTransaksi: number;
  totalBeratKg: number;
  totalDiskon: number;
  totalBiayaAntar: number;
  pendapatanTunai: number;
  pendapatanQris: number;
}

export interface RincianBuahTerjual {
  idBuah: number;
  namaBuah: string;
  simbolSatuan: string;
  totalBeratKg: number;
  totalPendapatan: number;
  jumlahTransaksi: number;
}

export interface RincianHarianBulanan {
  tanggal: string;
  pendapatanKasir: number;
  pendapatanOnline: number;
  totalPendapatan: number;
  jumlahTransaksi: number;
  totalBeratKg: number;
}

export interface AktivitasPenjualanHarian {
  id: number;
  sumber: 'Kasir' | 'Online';
  waktu: string;
  pihak: string;
  metodeBayar: 'Tunai' | 'QRIS';
  status: string | null;
  total: number;
  ringkasanItem: string;
}

export interface LaporanPenjualan {
  mode: ModeLaporan;
  periode: string;
  labelPeriode: string;
  ringkasan: RingkasanPenjualan;
  buahTerlaris: RincianBuahTerjual[];
  rincianHarian: RincianHarianBulanan[];
  daftarAktivitas: AktivitasPenjualanHarian[];
}
