// [AI] prompt: "Buat src/modules/stok/repository.ts untuk query SQL berparameter modul stok_masuk dan batch_stok dengan konversi NUMERIC ke number."

import type { PoolClient } from 'pg';
import { query } from '@/lib/db';
import type { StatusBatch } from '@/modules/fifo/types';
import type {
  BatchStok,
  RingkasanStokBuah,
  StokMasukDetail,
  StokMasukHeader,
} from './types';

interface BarisRingkasanStok {
  id_buah: number;
  nama_buah: string;
  nama_kategori: string;
  simbol: string;
  harga_per_kg: string;
  stok_minimum: string;
  total_stok_kg: string;
  jumlah_batch_aktif: string;
  aktif: boolean;
}

interface BarisBatchStok {
  id_batch: number;
  id_buah: number;
  nama_buah: string;
  simbol: string;
  id_stok_masuk: number;
  tanggal_masuk: Date | string;
  catatan: string | null;
  jumlah_masuk_kg: string;
  sisa_kg: string;
  harga_beli_per_kg: string | null;
  status_batch: StatusBatch;
}

interface BarisStokMasukHeader {
  id_stok_masuk: number;
  id_pengguna: number;
  nama_pengguna: string;
  tanggal_masuk: Date | string;
  total_biaya: string | null;
  catatan: string | null;
  jumlah_batch: string;
  total_kg: string;
}

function formatTanggalIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val);
}

function petakanBatch(row: BarisBatchStok): BatchStok {
  return {
    idBatch: Number(row.id_batch),
    idBuah: Number(row.id_buah),
    namaBuah: row.nama_buah,
    simbolSatuan: row.simbol,
    idStokMasuk: Number(row.id_stok_masuk),
    tanggalMasuk: formatTanggalIso(row.tanggal_masuk),
    catatanMasuk: row.catatan,
    jumlahMasukKg: Number(row.jumlah_masuk_kg),
    sisaKg: Number(row.sisa_kg),
    hargaBeliPerKg:
      row.harga_beli_per_kg !== null ? Number(row.harga_beli_per_kg) : null,
    statusBatch: row.status_batch,
  };
}

// [AI] prompt: "Ambil ringkasan total sisa stok FIFO per buah beserta status stok menipis terhadap stok_minimum."
export async function ambilRingkasanStokBuah(): Promise<RingkasanStokBuah[]> {
  const hasil = await query<BarisRingkasanStok>(
    `SELECT
       b.id_buah,
       b.nama_buah,
       k.nama_kategori,
       s.simbol,
       b.harga_per_kg,
       b.stok_minimum,
       b.aktif,
       COALESCE(
         SUM(CASE WHEN bs.status_batch = 'Tersedia' THEN bs.sisa_kg ELSE 0 END),
         0
       ) AS total_stok_kg,
       COUNT(CASE WHEN bs.status_batch = 'Tersedia' AND bs.sisa_kg > 0 THEN 1 END) AS jumlah_batch_aktif
     FROM buah b
     INNER JOIN kategori k ON b.id_kategori = k.id_kategori
     INNER JOIN satuan s ON b.id_satuan = s.id_satuan
     LEFT JOIN batch_stok bs ON b.id_buah = bs.id_buah
     GROUP BY b.id_buah, b.nama_buah, k.nama_kategori, s.simbol, b.harga_per_kg, b.stok_minimum, b.aktif
     ORDER BY b.aktif DESC, b.nama_buah ASC`
  );

  return hasil.rows.map((row) => {
    const totalStokKg = Number(row.total_stok_kg);
    const stokMinimum = Number(row.stok_minimum);
    return {
      idBuah: Number(row.id_buah),
      namaBuah: row.nama_buah,
      namaKategori: row.nama_kategori,
      simbolSatuan: row.simbol,
      hargaPerKg: Number(row.harga_per_kg),
      stokMinimum,
      totalStokKg,
      jumlahBatchAktif: Number(row.jumlah_batch_aktif),
      stokMenipis: row.aktif && totalStokKg <= stokMinimum,
      aktif: row.aktif,
    };
  });
}

// [AI] prompt: "Ambil daftar batch_stok dengan filter opsional idBuah dan statusBatch berurutan dari tanggal_masuk ASC lalu id_batch ASC untuk transparansi antrean FIFO."
export async function ambilDaftarBatchStok(filter?: {
  idBuah?: number;
  statusBatch?: StatusBatch;
  limit?: number;
}): Promise<BatchStok[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filter?.idBuah !== undefined) {
    values.push(filter.idBuah);
    conditions.push(`bs.id_buah = $${values.length}`);
  }

  if (filter?.statusBatch !== undefined) {
    values.push(filter.statusBatch);
    conditions.push(`bs.status_batch = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit =
    filter?.limit && filter.limit > 0 ? Math.min(filter.limit, 200) : 100;
  values.push(limit);

  const hasil = await query<BarisBatchStok>(
    `SELECT
       bs.id_batch,
       bs.id_buah,
       b.nama_buah,
       s.simbol,
       bs.id_stok_masuk,
       sm.tanggal_masuk,
       sm.catatan,
       bs.jumlah_masuk_kg,
       bs.sisa_kg,
       bs.harga_beli_per_kg,
       bs.status_batch
     FROM batch_stok bs
     INNER JOIN buah b ON bs.id_buah = b.id_buah
     INNER JOIN satuan s ON b.id_satuan = s.id_satuan
     INNER JOIN stok_masuk sm ON bs.id_stok_masuk = sm.id_stok_masuk
     ${whereClause}
     ORDER BY bs.status_batch ASC, sm.tanggal_masuk ASC, bs.id_batch ASC
     LIMIT $${values.length}`,
    values
  );

  return hasil.rows.map(petakanBatch);
}

// [AI] prompt: "Ambil daftar riwayat header penerimaan stok_masuk terbaru beserta ringkasan jumlah batch dan total kg."
export async function ambilDaftarStokMasuk(
  limit: number = 50
): Promise<StokMasukHeader[]> {
  const batas = Math.min(Math.max(limit, 1), 100);
  const hasil = await query<BarisStokMasukHeader>(
    `SELECT
       sm.id_stok_masuk,
       sm.id_pengguna,
       p.nama AS nama_pengguna,
       sm.tanggal_masuk,
       sm.total_biaya,
       sm.catatan,
       COUNT(bs.id_batch) AS jumlah_batch,
       COALESCE(SUM(bs.jumlah_masuk_kg), 0) AS total_kg
     FROM stok_masuk sm
     INNER JOIN pengguna p ON sm.id_pengguna = p.id_pengguna
     LEFT JOIN batch_stok bs ON sm.id_stok_masuk = bs.id_stok_masuk
     GROUP BY sm.id_stok_masuk, sm.id_pengguna, p.nama, sm.tanggal_masuk, sm.total_biaya, sm.catatan
     ORDER BY sm.tanggal_masuk DESC, sm.id_stok_masuk DESC
     LIMIT $1`,
    [batas]
  );

  return hasil.rows.map((row) => ({
    idStokMasuk: Number(row.id_stok_masuk),
    idPengguna: Number(row.id_pengguna),
    namaPengguna: row.nama_pengguna,
    tanggalMasuk: formatTanggalIso(row.tanggal_masuk),
    totalBiaya: row.total_biaya !== null ? Number(row.total_biaya) : null,
    catatan: row.catatan,
    jumlahBatch: Number(row.jumlah_batch),
    totalKg: Number(row.total_kg),
  }));
}

// [AI] prompt: "Ambil detail satu penerimaan stok_masuk beserta seluruh batch_stok di dalamnya."
export async function ambilStokMasukById(
  idStokMasuk: number
): Promise<StokMasukDetail | null> {
  const headerRes = await query<BarisStokMasukHeader>(
    `SELECT
       sm.id_stok_masuk,
       sm.id_pengguna,
       p.nama AS nama_pengguna,
       sm.tanggal_masuk,
       sm.total_biaya,
       sm.catatan,
       COUNT(bs.id_batch) AS jumlah_batch,
       COALESCE(SUM(bs.jumlah_masuk_kg), 0) AS total_kg
     FROM stok_masuk sm
     INNER JOIN pengguna p ON sm.id_pengguna = p.id_pengguna
     LEFT JOIN batch_stok bs ON sm.id_stok_masuk = bs.id_stok_masuk
     WHERE sm.id_stok_masuk = $1
     GROUP BY sm.id_stok_masuk, sm.id_pengguna, p.nama, sm.tanggal_masuk, sm.total_biaya, sm.catatan`,
    [idStokMasuk]
  );

  if (headerRes.rows.length === 0) {
    return null;
  }

  const row = headerRes.rows[0];
  const batchRes = await query<BarisBatchStok>(
    `SELECT
       bs.id_batch,
       bs.id_buah,
       b.nama_buah,
       s.simbol,
       bs.id_stok_masuk,
       sm.tanggal_masuk,
       sm.catatan,
       bs.jumlah_masuk_kg,
       bs.sisa_kg,
       bs.harga_beli_per_kg,
       bs.status_batch
     FROM batch_stok bs
     INNER JOIN buah b ON bs.id_buah = b.id_buah
     INNER JOIN satuan s ON b.id_satuan = s.id_satuan
     INNER JOIN stok_masuk sm ON bs.id_stok_masuk = sm.id_stok_masuk
     WHERE bs.id_stok_masuk = $1
     ORDER BY bs.id_batch ASC`,
    [idStokMasuk]
  );

  return {
    idStokMasuk: Number(row.id_stok_masuk),
    idPengguna: Number(row.id_pengguna),
    namaPengguna: row.nama_pengguna,
    tanggalMasuk: formatTanggalIso(row.tanggal_masuk),
    totalBiaya: row.total_biaya !== null ? Number(row.total_biaya) : null,
    catatan: row.catatan,
    jumlahBatch: Number(row.jumlah_batch),
    totalKg: Number(row.total_kg),
    batch: batchRes.rows.map(petakanBatch),
  };
}

// [AI] prompt: "Simpan header penerimaan stok baru ke tabel stok_masuk di dalam transaksi database."
export async function simpanStokMasuk(
  client: PoolClient,
  params: {
    idPengguna: number;
    totalBiaya: number | null;
    catatan: string | null;
  }
): Promise<{ idStokMasuk: number }> {
  const hasil = await client.query<{ id_stok_masuk: number }>(
    `INSERT INTO stok_masuk (id_pengguna, total_biaya, catatan)
     VALUES ($1, $2, $3)
     RETURNING id_stok_masuk`,
    [params.idPengguna, params.totalBiaya, params.catatan]
  );

  return { idStokMasuk: Number(hasil.rows[0].id_stok_masuk) };
}

// [AI] prompt: "Simpan baris batch_stok baru dengan sisa_kg sama dengan jumlah_masuk_kg dan status_batch Tersedia."
export async function simpanBatchStok(
  client: PoolClient,
  params: {
    idBuah: number;
    idStokMasuk: number;
    jumlahMasukKg: number;
    hargaBeliPerKg: number | null;
  }
): Promise<{ idBatch: number }> {
  const hasil = await client.query<{ id_batch: number }>(
    `INSERT INTO batch_stok
       (id_buah, id_stok_masuk, jumlah_masuk_kg, sisa_kg, harga_beli_per_kg, status_batch)
     VALUES ($1, $2, $3, $3, $4, 'Tersedia')
     RETURNING id_batch`,
    [
      params.idBuah,
      params.idStokMasuk,
      params.jumlahMasukKg,
      params.hargaBeliPerKg,
    ]
  );

  return { idBatch: Number(hasil.rows[0].id_batch) };
}
