// [AI] prompt: "Buat src/modules/fifo/service.ts berisi fungsi alokasiStokFifo(tx, params) yang mengunci batch tersedia, menghitung alokasi FIFO, memperbarui batch_stok, dan mencatat stok_keluar_fifo."

import type { PoolClient } from 'pg';
import { ErrorValidasi } from '@/lib/errors';
import { hitungAlokasiFifo } from './hitung';
import {
  ambilBatchTersediaForUpdate,
  perbaruiSisaBatch,
  simpanStokKeluarFifo,
} from './repository';
import type { AlokasiBatchItem, AlokasiFifoParams } from './types';

// [AI] prompt: "Fungsi alokasiStokFifo dijalankan di dalam transaksi database untuk mengurangi stok batch tertua secara atomik dan mencatat jejaknya di stok_keluar_fifo."
export async function alokasiStokFifo(
  tx: PoolClient,
  params: AlokasiFifoParams
): Promise<AlokasiBatchItem[]> {
  const punyaTransaksi = params.idDetailTransaksi !== undefined;
  const punyaPesanan = params.idDetailPesanan !== undefined;

  if (punyaTransaksi === punyaPesanan) {
    throw new ErrorValidasi(
      'Alokasi FIFO wajib menyertakan tepat satu sumber: idDetailTransaksi atau idDetailPesanan'
    );
  }

  const daftarBatch = await ambilBatchTersediaForUpdate(tx, params.idBuah);
  const hasilAlokasi = hitungAlokasiFifo(daftarBatch, params.beratKg);

  for (const alokasi of hasilAlokasi) {
    await perbaruiSisaBatch(
      tx,
      alokasi.idBatch,
      alokasi.sisaBaruKg,
      alokasi.statusBaru
    );

    await simpanStokKeluarFifo(tx, {
      idBatch: alokasi.idBatch,
      idDetailTransaksi: params.idDetailTransaksi ?? null,
      idDetailPesanan: params.idDetailPesanan ?? null,
      jumlahKeluarKg: alokasi.jumlahKeluarKg,
    });
  }

  return hasilAlokasi;
}
