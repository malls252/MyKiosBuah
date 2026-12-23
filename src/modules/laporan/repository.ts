// [AI] prompt: "Buat src/modules/laporan/repository.ts berisi query SQL berparameter untuk agregasi laporan penjualan harian dan bulanan."
import { query } from '@/lib/db';
import { bulatkan2, bulatkan3, type AgregatChannel } from './hitung';
import type {
  AktivitasPenjualanHarian,
  ModeLaporan,
  RincianBuahTerjual,
  RincianHarianBulanan,
} from './types';

function kondisiPeriode(kolom: string, mode: ModeLaporan): string {
  if (mode === 'harian') {
    return `DATE(${kolom} AT TIME ZONE 'Asia/Jakarta') = $1::date`;
  }
  return `TO_CHAR(${kolom} AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1`;
}

// [AI] prompt: "Agregasi total penjualan, metode bayar, diskon, dan berat terjual dari transaksi kasir."
export async function ambilAgregatKasir(
  mode: ModeLaporan,
  periode: string
): Promise<AgregatChannel> {
  const filterWaktu = kondisiPeriode('t.tanggal_waktu', mode);
  const res = await query<{
    total_transaksi: number;
    total_pendapatan: string;
    total_diskon: string;
    total_tunai: string;
    total_qris: string;
    total_berat_kg: string;
  }>(
    `WITH trx AS (
       SELECT
         t.id_transaksi,
         t.total_bayar,
         t.total_diskon,
         t.metode_bayar
       FROM transaksi t
       WHERE ${filterWaktu}
     ),
     berat AS (
       SELECT COALESCE(SUM(dt.berat_kg), 0) AS total_berat_kg
       FROM detail_transaksi dt
       JOIN trx ON trx.id_transaksi = dt.id_transaksi
     )
     SELECT
       COUNT(*)::int AS total_transaksi,
       COALESCE(SUM(trx.total_bayar), 0) AS total_pendapatan,
       COALESCE(SUM(trx.total_diskon), 0) AS total_diskon,
       COALESCE(SUM(CASE WHEN trx.metode_bayar = 'Tunai' THEN trx.total_bayar ELSE 0 END), 0) AS total_tunai,
       COALESCE(SUM(CASE WHEN trx.metode_bayar = 'QRIS' THEN trx.total_bayar ELSE 0 END), 0) AS total_qris,
       (SELECT total_berat_kg FROM berat) AS total_berat_kg
     FROM trx`,
    [periode]
  );

  const row = res.rows[0];
  return {
    totalTransaksi: Number(row?.total_transaksi ?? 0),
    totalPendapatan: bulatkan2(Number(row?.total_pendapatan ?? 0)),
    totalTunai: bulatkan2(Number(row?.total_tunai ?? 0)),
    totalQris: bulatkan2(Number(row?.total_qris ?? 0)),
    totalBeratKg: bulatkan3(Number(row?.total_berat_kg ?? 0)),
    tambahanNominal: bulatkan2(Number(row?.total_diskon ?? 0)),
  };
}

// [AI] prompt: "Agregasi total penjualan, metode bayar, biaya antar, dan berat terjual dari pesanan online."
export async function ambilAgregatOnline(
  mode: ModeLaporan,
  periode: string
): Promise<AgregatChannel> {
  const filterWaktu = kondisiPeriode('p.tanggal_pesanan', mode);
  const res = await query<{
    total_pesanan: number;
    total_pendapatan: string;
    total_biaya_antar: string;
    total_tunai: string;
    total_qris: string;
    total_berat_kg: string;
  }>(
    `WITH psn AS (
       SELECT
         p.id_pesanan,
         p.total_pesanan,
         p.biaya_antar,
         p.metode_bayar
       FROM pesanan p
       WHERE ${filterWaktu}
     ),
     berat AS (
       SELECT COALESCE(SUM(dp.berat_kg), 0) AS total_berat_kg
       FROM detail_pesanan dp
       JOIN psn ON psn.id_pesanan = dp.id_pesanan
     )
     SELECT
       COUNT(*)::int AS total_pesanan,
       COALESCE(SUM(psn.total_pesanan), 0) AS total_pendapatan,
       COALESCE(SUM(psn.biaya_antar), 0) AS total_biaya_antar,
       COALESCE(SUM(CASE WHEN psn.metode_bayar = 'Tunai' THEN psn.total_pesanan ELSE 0 END), 0) AS total_tunai,
       COALESCE(SUM(CASE WHEN psn.metode_bayar = 'QRIS' THEN psn.total_pesanan ELSE 0 END), 0) AS total_qris,
       (SELECT total_berat_kg FROM berat) AS total_berat_kg
     FROM psn`,
    [periode]
  );

  const row = res.rows[0];
  return {
    totalTransaksi: Number(row?.total_pesanan ?? 0),
    totalPendapatan: bulatkan2(Number(row?.total_pendapatan ?? 0)),
    totalTunai: bulatkan2(Number(row?.total_tunai ?? 0)),
    totalQris: bulatkan2(Number(row?.total_qris ?? 0)),
    totalBeratKg: bulatkan3(Number(row?.total_berat_kg ?? 0)),
    tambahanNominal: bulatkan2(Number(row?.total_biaya_antar ?? 0)),
  };
}

// [AI] prompt: "Ambil rekap penjualan per buah gabungan dari kasir dan pesanan online pada periode tertentu."
export async function ambilBuahTerlaris(
  mode: ModeLaporan,
  periode: string
): Promise<RincianBuahTerjual[]> {
  const filterKasir = kondisiPeriode('t.tanggal_waktu', mode);
  const filterOnline = kondisiPeriode('p.tanggal_pesanan', mode);

  const res = await query<{
    id_buah: number;
    nama_buah: string;
    simbol_satuan: string;
    total_berat_kg: string;
    total_pendapatan: string;
    jumlah_transaksi: number;
  }>(
    `WITH item_gabungan AS (
       SELECT
         dt.id_buah,
         dt.berat_kg,
         dt.subtotal
       FROM detail_transaksi dt
       JOIN transaksi t ON t.id_transaksi = dt.id_transaksi
       WHERE ${filterKasir}
       UNION ALL
       SELECT
         dp.id_buah,
         dp.berat_kg,
         dp.subtotal
       FROM detail_pesanan dp
       JOIN pesanan p ON p.id_pesanan = dp.id_pesanan
       WHERE ${filterOnline}
     )
     SELECT
       b.id_buah,
       b.nama_buah,
       s.simbol AS simbol_satuan,
       COALESCE(SUM(ig.berat_kg), 0) AS total_berat_kg,
       COALESCE(SUM(ig.subtotal), 0) AS total_pendapatan,
       COUNT(*)::int AS jumlah_transaksi
     FROM item_gabungan ig
     JOIN buah b ON b.id_buah = ig.id_buah
     JOIN satuan s ON s.id_satuan = b.id_satuan
     GROUP BY b.id_buah, b.nama_buah, s.simbol
     ORDER BY total_pendapatan DESC, total_berat_kg DESC, b.nama_buah ASC`,
    [periode]
  );

  return res.rows.map((row) => ({
    idBuah: Number(row.id_buah),
    namaBuah: row.nama_buah,
    simbolSatuan: row.simbol_satuan,
    totalBeratKg: bulatkan3(Number(row.total_berat_kg)),
    totalPendapatan: bulatkan2(Number(row.total_pendapatan)),
    jumlahTransaksi: Number(row.jumlah_transaksi),
  }));
}

// [AI] prompt: "Ambil rekap penjualan harian dalam satu bulan (YYYY-MM) untuk laporan bulanan."
export async function ambilRincianHarianBulan(
  bulan: string
): Promise<RincianHarianBulanan[]> {
  const res = await query<{
    tanggal: string;
    pendapatan_kasir: string;
    pendapatan_online: string;
    total_pendapatan: string;
    jumlah_transaksi: number;
    total_berat_kg: string;
  }>(
    `WITH kasir_harian AS (
       SELECT
         TO_CHAR(t.tanggal_waktu AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
         COUNT(*)::int AS jml,
         COALESCE(SUM(t.total_bayar), 0) AS pendapatan
       FROM transaksi t
       WHERE TO_CHAR(t.tanggal_waktu AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1
       GROUP BY 1
     ),
     kasir_berat AS (
       SELECT
         TO_CHAR(t.tanggal_waktu AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
         COALESCE(SUM(dt.berat_kg), 0) AS berat
       FROM detail_transaksi dt
       JOIN transaksi t ON t.id_transaksi = dt.id_transaksi
       WHERE TO_CHAR(t.tanggal_waktu AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1
       GROUP BY 1
     ),
     online_harian AS (
       SELECT
         TO_CHAR(p.tanggal_pesanan AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
         COUNT(*)::int AS jml,
         COALESCE(SUM(p.total_pesanan), 0) AS pendapatan
       FROM pesanan p
       WHERE TO_CHAR(p.tanggal_pesanan AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1
       GROUP BY 1
     ),
     online_berat AS (
       SELECT
         TO_CHAR(p.tanggal_pesanan AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
         COALESCE(SUM(dp.berat_kg), 0) AS berat
       FROM detail_pesanan dp
       JOIN pesanan p ON p.id_pesanan = dp.id_pesanan
       WHERE TO_CHAR(p.tanggal_pesanan AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = $1
       GROUP BY 1
     ),
     semua_tanggal AS (
       SELECT tanggal FROM kasir_harian
       UNION
       SELECT tanggal FROM online_harian
     )
     SELECT
       st.tanggal,
       COALESCE(kh.pendapatan, 0) AS pendapatan_kasir,
       COALESCE(oh.pendapatan, 0) AS pendapatan_online,
       (COALESCE(kh.pendapatan, 0) + COALESCE(oh.pendapatan, 0)) AS total_pendapatan,
       (COALESCE(kh.jml, 0) + COALESCE(oh.jml, 0))::int AS jumlah_transaksi,
       (COALESCE(kb.berat, 0) + COALESCE(ob.berat, 0)) AS total_berat_kg
     FROM semua_tanggal st
     LEFT JOIN kasir_harian kh ON kh.tanggal = st.tanggal
     LEFT JOIN kasir_berat kb ON kb.tanggal = st.tanggal
     LEFT JOIN online_harian oh ON oh.tanggal = st.tanggal
     LEFT JOIN online_berat ob ON ob.tanggal = st.tanggal
     ORDER BY st.tanggal ASC`,
    [bulan]
  );

  return res.rows.map((row) => ({
    tanggal: row.tanggal,
    pendapatanKasir: bulatkan2(Number(row.pendapatan_kasir)),
    pendapatanOnline: bulatkan2(Number(row.pendapatan_online)),
    totalPendapatan: bulatkan2(Number(row.total_pendapatan)),
    jumlahTransaksi: Number(row.jumlah_transaksi),
    totalBeratKg: bulatkan3(Number(row.total_berat_kg)),
  }));
}

// [AI] prompt: "Ambil daftar transaksi kasir dan pesanan online pada satu tanggal (YYYY-MM-DD) untuk laporan harian."
export async function ambilAktivitasHarian(
  tanggal: string
): Promise<AktivitasPenjualanHarian[]> {
  const [resKasir, resOnline] = await Promise.all([
    query<{
      id_transaksi: number;
      tanggal_waktu: Date;
      nama_kasir: string;
      metode_bayar: 'Tunai' | 'QRIS';
      total_bayar: string;
      ringkasan_item: string | null;
    }>(
      `SELECT
         t.id_transaksi,
         t.tanggal_waktu,
         u.nama AS nama_kasir,
         t.metode_bayar,
         t.total_bayar,
         STRING_AGG(
           b.nama_buah || ' ' || TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM dt.berat_kg::text)) || ' ' || s.simbol,
           ', ' ORDER BY dt.id_detail_transaksi
         ) AS ringkasan_item
       FROM transaksi t
       JOIN pengguna u ON u.id_pengguna = t.id_pengguna
       LEFT JOIN detail_transaksi dt ON dt.id_transaksi = t.id_transaksi
       LEFT JOIN buah b ON b.id_buah = dt.id_buah
       LEFT JOIN satuan s ON s.id_satuan = b.id_satuan
       WHERE DATE(t.tanggal_waktu AT TIME ZONE 'Asia/Jakarta') = $1::date
       GROUP BY t.id_transaksi, u.nama
       ORDER BY t.tanggal_waktu DESC, t.id_transaksi DESC`,
      [tanggal]
    ),
    query<{
      id_pesanan: number;
      tanggal_pesanan: Date;
      nama_pembeli: string;
      metode_bayar: 'Tunai' | 'QRIS';
      status_pesanan: string;
      total_pesanan: string;
      ringkasan_item: string | null;
    }>(
      `SELECT
         p.id_pesanan,
         p.tanggal_pesanan,
         u.nama AS nama_pembeli,
         p.metode_bayar,
         p.status_pesanan,
         p.total_pesanan,
         STRING_AGG(
           b.nama_buah || ' ' || TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM dp.berat_kg::text)) || ' ' || s.simbol,
           ', ' ORDER BY dp.id_detail_pesanan
         ) AS ringkasan_item
       FROM pesanan p
       JOIN pengguna u ON u.id_pengguna = p.id_pengguna
       LEFT JOIN detail_pesanan dp ON dp.id_pesanan = p.id_pesanan
       LEFT JOIN buah b ON b.id_buah = dp.id_buah
       LEFT JOIN satuan s ON s.id_satuan = b.id_satuan
       WHERE DATE(p.tanggal_pesanan AT TIME ZONE 'Asia/Jakarta') = $1::date
       GROUP BY p.id_pesanan, u.nama
       ORDER BY p.tanggal_pesanan DESC, p.id_pesanan DESC`,
      [tanggal]
    ),
  ]);

  const gabungan: AktivitasPenjualanHarian[] = [
    ...resKasir.rows.map((r) => ({
      id: Number(r.id_transaksi),
      sumber: 'Kasir' as const,
      waktu: r.tanggal_waktu.toISOString(),
      pihak: r.nama_kasir,
      metodeBayar: r.metode_bayar,
      status: null,
      total: bulatkan2(Number(r.total_bayar)),
      ringkasanItem: r.ringkasan_item ?? '-',
    })),
    ...resOnline.rows.map((r) => ({
      id: Number(r.id_pesanan),
      sumber: 'Online' as const,
      waktu: r.tanggal_pesanan.toISOString(),
      pihak: r.nama_pembeli,
      metodeBayar: r.metode_bayar,
      status: r.status_pesanan,
      total: bulatkan2(Number(r.total_pesanan)),
      ringkasanItem: r.ringkasan_item ?? '-',
    })),
  ];

  return gabungan.sort(
    (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()
  );
}
