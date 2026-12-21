// [AI] prompt: "Buat src/modules/pesanan/repository.ts berisi seluruh query SQL berparameter untuk tabel pesanan dan detail_pesanan, serta pemetaan kolom snake_case ke camelCase."
import type { PoolClient } from 'pg';
import { query } from '@/lib/db';
import type {
  DetailPesananItem,
  InfoLokasiPesanan,
  MetodeBayar,
  MetodePengiriman,
  Pesanan,
  StatusPesanan,
} from './types';

interface BarisPesanan {
  id_pesanan: number;
  id_pengguna: number;
  nama_pembeli: string;
  no_telepon_pembeli: string | null;
  tanggal_pesanan: Date | string;
  metode_pengiriman: MetodePengiriman;
  alamat_kirim: string | null;
  tujuan_lat: string | number | null;
  tujuan_lng: string | number | null;
  kurir_lat: string | number | null;
  kurir_lng: string | number | null;
  lokasi_diperbarui_pada: Date | string | null;
  biaya_antar: string;
  metode_bayar: MetodeBayar;
  status_pesanan: StatusPesanan;
  total_pesanan: string;
}

interface BarisDetailPesanan {
  id_detail_pesanan: number;
  id_pesanan: number;
  id_buah: number;
  nama_buah: string;
  simbol_satuan: string;
  berat_kg: string;
  harga_satuan: string;
  subtotal: string;
}

// [AI] prompt: "Fungsi pembantu memetakan baris query detail_pesanan ke tipe DetailPesananItem dengan konversi NUMERIC ke number."
function petakanDetail(baris: BarisDetailPesanan): DetailPesananItem {
  return {
    idDetailPesanan: baris.id_detail_pesanan,
    idBuah: baris.id_buah,
    namaBuah: baris.nama_buah,
    simbolSatuan: baris.simbol_satuan,
    beratKg: Number(baris.berat_kg),
    hargaSatuan: Number(baris.harga_satuan),
    subtotal: Number(baris.subtotal),
  };
}

// [AI] prompt: "Fungsi pembantu memetakan baris query pesanan dan daftar itemnya ke tipe Pesanan."
function petakanPesanan(baris: BarisPesanan, items: DetailPesananItem[]): Pesanan {
  const biayaAntar = Number(baris.biaya_antar);
  const totalPesanan = Number(baris.total_pesanan);
  const subtotalProduk = Math.round((totalPesanan - biayaAntar) * 100) / 100;
  const tanggal =
    baris.tanggal_pesanan instanceof Date
      ? baris.tanggal_pesanan.toISOString()
      : String(baris.tanggal_pesanan);
  const lokasiUpdated =
    baris.lokasi_diperbarui_pada instanceof Date
      ? baris.lokasi_diperbarui_pada.toISOString()
      : baris.lokasi_diperbarui_pada
        ? String(baris.lokasi_diperbarui_pada)
        : null;

  return {
    idPesanan: baris.id_pesanan,
    idPengguna: baris.id_pengguna,
    namaPembeli: baris.nama_pembeli,
    noTeleponPembeli: baris.no_telepon_pembeli,
    tanggalPesanan: tanggal,
    metodePengiriman: baris.metode_pengiriman,
    alamatKirim: baris.alamat_kirim,
    tujuanLat: baris.tujuan_lat !== null && baris.tujuan_lat !== undefined ? Number(baris.tujuan_lat) : null,
    tujuanLng: baris.tujuan_lng !== null && baris.tujuan_lng !== undefined ? Number(baris.tujuan_lng) : null,
    kurirLat: baris.kurir_lat !== null && baris.kurir_lat !== undefined ? Number(baris.kurir_lat) : null,
    kurirLng: baris.kurir_lng !== null && baris.kurir_lng !== undefined ? Number(baris.kurir_lng) : null,
    lokasiDiperbaruiPada: lokasiUpdated,
    biayaAntar,
    metodeBayar: baris.metode_bayar,
    statusPesanan: baris.status_pesanan,
    subtotalProduk,
    totalPesanan,
    item: items,
  };
}

// [AI] prompt: "Simpan baris baru ke tabel pesanan beserta koordinat tujuan pengiriman di dalam transaksi database."
export async function simpanPesanan(
  client: PoolClient,
  data: {
    idPengguna: number;
    metodePengiriman: MetodePengiriman;
    alamatKirim: string | null;
    tujuanLat: number | null;
    tujuanLng: number | null;
    biayaAntar: number;
    metodeBayar: MetodeBayar;
    totalPesanan: number;
  }
): Promise<{ idPesanan: number; tanggalPesanan: string }> {
  const hasil = await client.query<{ id_pesanan: number; tanggal_pesanan: Date | string }>(
    `INSERT INTO pesanan (
      id_pengguna,
      metode_pengiriman,
      alamat_kirim,
      tujuan_lat,
      tujuan_lng,
      biaya_antar,
      metode_bayar,
      total_pesanan
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id_pesanan, tanggal_pesanan`,
    [
      data.idPengguna,
      data.metodePengiriman,
      data.alamatKirim,
      data.tujuanLat,
      data.tujuanLng,
      data.biayaAntar,
      data.metodeBayar,
      data.totalPesanan,
    ]
  );

  const baris = hasil.rows[0];
  return {
    idPesanan: baris.id_pesanan,
    tanggalPesanan:
      baris.tanggal_pesanan instanceof Date
        ? baris.tanggal_pesanan.toISOString()
        : String(baris.tanggal_pesanan),
  };
}

// [AI] prompt: "Simpan satu baris item ke tabel detail_pesanan di dalam transaksi database."
export async function simpanDetailPesanan(
  client: PoolClient,
  data: {
    idPesanan: number;
    idBuah: number;
    beratKg: number;
    hargaSatuan: number;
    subtotal: number;
  }
): Promise<number> {
  const hasil = await client.query<{ id_detail_pesanan: number }>(
    `INSERT INTO detail_pesanan (
      id_pesanan,
      id_buah,
      berat_kg,
      harga_satuan,
      subtotal
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id_detail_pesanan`,
    [data.idPesanan, data.idBuah, data.beratKg, data.hargaSatuan, data.subtotal]
  );

  return hasil.rows[0].id_detail_pesanan;
}

// [AI] prompt: "Ambil daftar pesanan dengan filter opsional idPengguna, status, pencarian nama/ID, serta pagination."
export async function ambilDaftarPesanan(opsi: {
  idPengguna?: number;
  status?: StatusPesanan;
  cari?: string;
  limit?: number;
  offset?: number;
}): Promise<Pesanan[]> {
  const kondisi: string[] = [];
  const params: unknown[] = [];

  if (opsi.idPengguna !== undefined) {
    params.push(opsi.idPengguna);
    kondisi.push(`p.id_pengguna = $${params.length}`);
  }

  if (opsi.status) {
    params.push(opsi.status);
    kondisi.push(`p.status_pesanan = $${params.length}`);
  }

  if (opsi.cari && opsi.cari.trim().length > 0) {
    params.push(`%${opsi.cari.trim()}%`);
    const idx = params.length;
    kondisi.push(`(u.nama ILIKE $${idx} OR CAST(p.id_pesanan AS TEXT) ILIKE $${idx})`);
  }

  const whereClause = kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '';
  const limit = opsi.limit ?? 30;
  const offset = opsi.offset ?? 0;

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const hasilPesanan = await query<BarisPesanan>(
    `SELECT
      p.id_pesanan,
      p.id_pengguna,
      u.nama AS nama_pembeli,
      u.no_telepon AS no_telepon_pembeli,
      p.tanggal_pesanan,
      p.metode_pengiriman,
      p.alamat_kirim,
      p.tujuan_lat,
      p.tujuan_lng,
      p.kurir_lat,
      p.kurir_lng,
      p.lokasi_diperbarui_pada,
      p.biaya_antar,
      p.metode_bayar,
      p.status_pesanan,
      p.total_pesanan
    FROM pesanan p
    JOIN pengguna u ON u.id_pengguna = p.id_pengguna
    ${whereClause}
    ORDER BY p.tanggal_pesanan DESC, p.id_pesanan DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  if (hasilPesanan.rows.length === 0) {
    return [];
  }

  const ids = hasilPesanan.rows.map((r) => r.id_pesanan);
  const hasilDetail = await query<BarisDetailPesanan>(
    `SELECT
      dp.id_detail_pesanan,
      dp.id_pesanan,
      dp.id_buah,
      b.nama_buah,
      s.simbol AS simbol_satuan,
      dp.berat_kg,
      dp.harga_satuan,
      dp.subtotal
    FROM detail_pesanan dp
    JOIN buah b ON b.id_buah = dp.id_buah
    JOIN satuan s ON s.id_satuan = b.id_satuan
    WHERE dp.id_pesanan = ANY($1::int[])
    ORDER BY dp.id_detail_pesanan ASC`,
    [ids]
  );

  const petaDetail = new Map<number, DetailPesananItem[]>();
  for (const baris of hasilDetail.rows) {
    const daftar = petaDetail.get(baris.id_pesanan) ?? [];
    daftar.push(petakanDetail(baris));
    petaDetail.set(baris.id_pesanan, daftar);
  }

  return hasilPesanan.rows.map((baris) =>
    petakanPesanan(baris, petaDetail.get(baris.id_pesanan) ?? [])
  );
}

// [AI] prompt: "Ambil satu pesanan lengkap beserta detail itemnya berdasarkan idPesanan."
export async function ambilPesananById(
  idPesanan: number,
  client?: PoolClient
): Promise<Pesanan | null> {
  const jalankan = client
    ? <T extends object>(teks: string, params: unknown[]) => client.query<T>(teks, params)
    : <T extends object>(teks: string, params: unknown[]) => query<T>(teks, params);

  const hasilPesanan = await jalankan<BarisPesanan>(
    `SELECT
      p.id_pesanan,
      p.id_pengguna,
      u.nama AS nama_pembeli,
      u.no_telepon AS no_telepon_pembeli,
      p.tanggal_pesanan,
      p.metode_pengiriman,
      p.alamat_kirim,
      p.tujuan_lat,
      p.tujuan_lng,
      p.kurir_lat,
      p.kurir_lng,
      p.lokasi_diperbarui_pada,
      p.biaya_antar,
      p.metode_bayar,
      p.status_pesanan,
      p.total_pesanan
    FROM pesanan p
    JOIN pengguna u ON u.id_pengguna = p.id_pengguna
    WHERE p.id_pesanan = $1`,
    [idPesanan]
  );

  if (hasilPesanan.rows.length === 0) {
    return null;
  }

  const hasilDetail = await jalankan<BarisDetailPesanan>(
    `SELECT
      dp.id_detail_pesanan,
      dp.id_pesanan,
      dp.id_buah,
      b.nama_buah,
      s.simbol AS simbol_satuan,
      dp.berat_kg,
      dp.harga_satuan,
      dp.subtotal
    FROM detail_pesanan dp
    JOIN buah b ON b.id_buah = dp.id_buah
    JOIN satuan s ON s.id_satuan = b.id_satuan
    WHERE dp.id_pesanan = $1
    ORDER BY dp.id_detail_pesanan ASC`,
    [idPesanan]
  );

  return petakanPesanan(hasilPesanan.rows[0], hasilDetail.rows.map(petakanDetail));
}

// [AI] prompt: "Perbarui status_pesanan dan koordinat awal kurir bila status diubah menjadi Sedang Diantar."
export async function ubahStatusPesananDb(
  idPesanan: number,
  statusPesanan: StatusPesanan,
  koordinatKurir?: { lat: number; lng: number } | null
): Promise<boolean> {
  if (koordinatKurir) {
    const hasil = await query(
      `UPDATE pesanan
       SET status_pesanan = $1,
           kurir_lat = COALESCE(kurir_lat, $3),
           kurir_lng = COALESCE(kurir_lng, $4),
           lokasi_diperbarui_pada = COALESCE(lokasi_diperbarui_pada, CURRENT_TIMESTAMP)
       WHERE id_pesanan = $2`,
      [statusPesanan, idPesanan, koordinatKurir.lat, koordinatKurir.lng]
    );
    return (hasil.rowCount ?? 0) > 0;
  }

  const hasil = await query(
    `UPDATE pesanan
     SET status_pesanan = $1
     WHERE id_pesanan = $2`,
    [statusPesanan, idPesanan]
  );
  return (hasil.rowCount ?? 0) > 0;
}

// [AI] prompt: "Perbarui posisi koordinat live kurir pada pesanan."
export async function perbaruiLokasiKurirDb(
  idPesanan: number,
  lat: number,
  lng: number
): Promise<InfoLokasiPesanan | null> {
  const hasil = await query<{
    id_pesanan: number;
    status_pesanan: StatusPesanan;
    metode_pengiriman: MetodePengiriman;
    alamat_kirim: string | null;
    tujuan_lat: string | number | null;
    tujuan_lng: string | number | null;
    kurir_lat: string | number | null;
    kurir_lng: string | number | null;
    lokasi_diperbarui_pada: Date | string | null;
  }>(
    `UPDATE pesanan
     SET kurir_lat = $2,
         kurir_lng = $3,
         lokasi_diperbarui_pada = CURRENT_TIMESTAMP
     WHERE id_pesanan = $1
     RETURNING
       id_pesanan,
       status_pesanan,
       metode_pengiriman,
       alamat_kirim,
       tujuan_lat,
       tujuan_lng,
       kurir_lat,
       kurir_lng,
       lokasi_diperbarui_pada`,
    [idPesanan, lat, lng]
  );

  if (hasil.rows.length === 0) return null;
  const b = hasil.rows[0];
  return {
    idPesanan: b.id_pesanan,
    statusPesanan: b.status_pesanan,
    metodePengiriman: b.metode_pengiriman,
    alamatKirim: b.alamat_kirim,
    tujuanLat: b.tujuan_lat !== null && b.tujuan_lat !== undefined ? Number(b.tujuan_lat) : null,
    tujuanLng: b.tujuan_lng !== null && b.tujuan_lng !== undefined ? Number(b.tujuan_lng) : null,
    kurirLat: b.kurir_lat !== null && b.kurir_lat !== undefined ? Number(b.kurir_lat) : null,
    kurirLng: b.kurir_lng !== null && b.kurir_lng !== undefined ? Number(b.kurir_lng) : null,
    lokasiDiperbaruiPada:
      b.lokasi_diperbarui_pada instanceof Date
        ? b.lokasi_diperbarui_pada.toISOString()
        : b.lokasi_diperbarui_pada
          ? String(b.lokasi_diperbarui_pada)
          : null,
  };
}

// [AI] prompt: "Hapus detail_pesanan lalu pesanan dalam satu transaksi saat pesanan dibatalkan."
export async function hapusPesananDb(client: PoolClient, idPesanan: number): Promise<boolean> {
  await client.query(`DELETE FROM detail_pesanan WHERE id_pesanan = $1`, [idPesanan]);
  const hasil = await client.query(`DELETE FROM pesanan WHERE id_pesanan = $1`, [idPesanan]);
  return (hasil.rowCount ?? 0) > 0;
}
