// [AI] prompt: "Buat src/modules/fifo/repository.ts berisi query SQL berparameter sesuai AD-4 (urut tanggal_masuk ASC, id_batch ASC dengan FOR UPDATE OF bs) pada batch_stok, pembaruan sisa_kg/status_batch, dan pencatatan stok_keluar_fifo."

import type { PoolClient } from 'pg';
import type { BatchTersedia, StatusBatch } from './types';

interface BarisBatchTersedia {
  id_batch: number;
  sisa_kg: string;
}

// [AI] prompt: "Ambil daftar batch berstatus Tersedia milik id_buah tertentu berurutan dari tanggal_masuk ASC lalu id_batch ASC dengan FOR UPDATE OF bs untuk mencegah race condition FIFO."
export async function ambilBatchTersediaForUpdate(
  client: PoolClient,
  idBuah: number
): Promise<BatchTersedia[]> {
  const hasil = await client.query<BarisBatchTersedia>(
    `SELECT bs.id_batch, bs.sisa_kg
     FROM batch_stok bs
     INNER JOIN stok_masuk sm ON bs.id_stok_masuk = sm.id_stok_masuk
     WHERE bs.id_buah = $1
       AND bs.status_batch = 'Tersedia'
       AND bs.sisa_kg > 0
     ORDER BY sm.tanggal_masuk ASC, bs.id_batch ASC
     FOR UPDATE OF bs`,
    [idBuah]
  );

  return hasil.rows.map((row) => ({
    idBatch: Number(row.id_batch),
    sisaKg: Number(row.sisa_kg),
  }));
}

// [AI] prompt: "Perbarui sisa_kg dan status_batch pada tabel batch_stok setelah alokasi FIFO."
export async function perbaruiSisaBatch(
  client: PoolClient,
  idBatch: number,
  sisaBaruKg: number,
  statusBaru: StatusBatch
): Promise<void> {
  await client.query(
    `UPDATE batch_stok
     SET sisa_kg = $1,
         status_batch = $2
     WHERE id_batch = $3`,
    [sisaBaruKg, statusBaru, idBatch]
  );
}

// [AI] prompt: "Catat jejak pengurangan stok per batch ke tabel stok_keluar_fifo dengan referensi detail transaksi atau detail pesanan."
export async function simpanStokKeluarFifo(
  client: PoolClient,
  params: {
    idBatch: number;
    idDetailTransaksi: number | null;
    idDetailPesanan: number | null;
    jumlahKeluarKg: number;
  }
): Promise<number> {
  const hasil = await client.query<{ id_stok_keluar: number }>(
    `INSERT INTO stok_keluar_fifo
       (id_batch, id_detail_transaksi, id_detail_pesanan, jumlah_keluar_kg)
     VALUES ($1, $2, $3, $4)
     RETURNING id_stok_keluar`,
    [
      params.idBatch,
      params.idDetailTransaksi,
      params.idDetailPesanan,
      params.jumlahKeluarKg,
    ]
  );

  return Number(hasil.rows[0].id_stok_keluar);
}
