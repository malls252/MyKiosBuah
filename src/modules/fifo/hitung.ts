// [AI] prompt: "Buat src/modules/fifo/hitung.ts berisi fungsi murni hitungAlokasiFifo untuk menghitung pengurangan stok batch berurutan dari batch tertua dengan pembulatan 3 desimal dan melempar StokTidakCukupError jika stok kurang."

import { ErrorValidasi, StokTidakCukupError } from '@/lib/errors';
import type { AlokasiBatchItem, BatchTersedia } from './types';

// [AI] prompt: "Helper pembulatan 3 angka di belakang koma sesuai presisi NUMERIC(10,3) di PostgreSQL."
export function bulatkanBerat(nilai: number): number {
  return Math.round(nilai * 1000) / 1000;
}

// [AI] prompt: "Fungsi murni hitungAlokasiFifo(daftarBatch, beratDimintaKg) mengalokasikan kebutuhan berat dari batch paling awal (FIFO) hingga terpenuhi atau melempar StokTidakCukupError."
export function hitungAlokasiFifo(
  daftarBatch: BatchTersedia[],
  beratDimintaKg: number
): AlokasiBatchItem[] {
  const targetBerat = bulatkanBerat(beratDimintaKg);

  if (!Number.isFinite(targetBerat) || targetBerat <= 0) {
    throw new ErrorValidasi('Berat permintaan stok harus lebih dari 0 kg');
  }

  let sisaDibutuhkan = targetBerat;
  let totalTersedia = 0;
  const hasilAlokasi: AlokasiBatchItem[] = [];

  for (const batch of daftarBatch) {
    const sisaBatch = bulatkanBerat(batch.sisaKg);
    if (sisaBatch <= 0) {
      continue;
    }

    totalTersedia = bulatkanBerat(totalTersedia + sisaBatch);

    if (sisaDibutuhkan <= 0) {
      continue;
    }

    const jumlahAmbil = bulatkanBerat(Math.min(sisaBatch, sisaDibutuhkan));
    const sisaBaruKg = bulatkanBerat(sisaBatch - jumlahAmbil);
    const statusBaru = sisaBaruKg <= 0 ? 'Habis' : 'Tersedia';

    hasilAlokasi.push({
      idBatch: batch.idBatch,
      jumlahKeluarKg: jumlahAmbil,
      sisaBaruKg: sisaBaruKg <= 0 ? 0 : sisaBaruKg,
      statusBaru,
    });

    sisaDibutuhkan = bulatkanBerat(sisaDibutuhkan - jumlahAmbil);
  }

  if (sisaDibutuhkan > 0) {
    throw new StokTidakCukupError(
      `Stok buah tidak mencukupi (tersedia ${totalTersedia} kg, diminta ${targetBerat} kg)`
    );
  }

  return hasilAlokasi;
}
