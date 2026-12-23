// [AI] prompt: "Buat src/modules/laporan/service.ts untuk merakit LaporanPenjualan harian dan bulanan."
import {
  bangunRingkasanGabungan,
  dapatkanBulanIniJakarta,
  dapatkanHariIniJakarta,
  formatLabelBulanId,
  formatLabelTanggalId,
} from './hitung';
import {
  ambilAgregatKasir,
  ambilAgregatOnline,
  ambilAktivitasHarian,
  ambilBuahTerlaris,
  ambilRincianHarianBulan,
} from './repository';
import type { LaporanPenjualan, ModeLaporan } from './types';

// [AI] prompt: "Ambil laporan penjualan lengkap (ringkasan, buah terlaris, dan detail harian/bulanan) sesuai mode."
export async function ambilLaporanPenjualan(opsi: {
  mode: ModeLaporan;
  tanggal?: string;
  bulan?: string;
}): Promise<LaporanPenjualan> {
  const mode = opsi.mode;
  const periode =
    mode === 'harian'
      ? (opsi.tanggal ?? dapatkanHariIniJakarta(0))
      : (opsi.bulan ?? dapatkanBulanIniJakarta(0));

  const labelPeriode =
    mode === 'harian'
      ? formatLabelTanggalId(periode)
      : formatLabelBulanId(periode);

  const [kasir, online, buahTerlaris, rincianHarian, daftarAktivitas] =
    await Promise.all([
      ambilAgregatKasir(mode, periode),
      ambilAgregatOnline(mode, periode),
      ambilBuahTerlaris(mode, periode),
      mode === 'bulanan' ? ambilRincianHarianBulan(periode) : Promise.resolve([]),
      mode === 'harian' ? ambilAktivitasHarian(periode) : Promise.resolve([]),
    ]);

  return {
    mode,
    periode,
    labelPeriode,
    ringkasan: bangunRingkasanGabungan(kasir, online),
    buahTerlaris,
    rincianHarian,
    daftarAktivitas,
  };
}
