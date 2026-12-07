// [AI] prompt: "Buat src/modules/stok/service.ts berisi logika bisnis pencatatan stok masuk (validasi buah aktif, kalkulasi totalBiaya di server, transaksi atomik header + batch) dan pengambilan data ringkasan/batch/riwayat."

import { jalankanTransaksiDb } from '@/lib/db';
import { ErrorTidakDitemukan, ErrorValidasi } from '@/lib/errors';
import { bulatkanBerat } from '@/modules/fifo/hitung';
import type { StatusBatch } from '@/modules/fifo/types';
import { getDaftarBuahAktif } from '@/modules/master/service';
import {
  ambilDaftarBatchStok,
  ambilDaftarStokMasuk,
  ambilRingkasanStokBuah,
  ambilStokMasukById,
  simpanBatchStok,
  simpanStokMasuk,
} from './repository';
import type {
  BatchStok,
  BuatStokMasukInput,
  RingkasanStokBuah,
  StokMasukDetail,
  StokMasukHeader,
} from './types';

// [AI] prompt: "Fungsi murni hitungTotalBiayaStokMasuk untuk menjumlahkan total biaya pembelian batch; mengembalikan null jika tidak ada harga beli yang diisi."
export function hitungTotalBiayaStokMasuk(
  items: Array<{ jumlahMasukKg: number; hargaBeliPerKg?: number | null }>
): number | null {
  let adaHarga = false;
  let total = 0;

  for (const item of items) {
    if (
      item.hargaBeliPerKg !== undefined &&
      item.hargaBeliPerKg !== null
    ) {
      adaHarga = true;
      total += bulatkanBerat(item.jumlahMasukKg) * item.hargaBeliPerKg;
    }
  }

  return adaHarga ? Math.round(total * 100) / 100 : null;
}

// [AI] prompt: "Ambil ringkasan sisa stok FIFO per buah."
export async function getRingkasanStokBuah(): Promise<RingkasanStokBuah[]> {
  return ambilRingkasanStokBuah();
}

// [AI] prompt: "Ambil daftar batch stok dengan filter opsional."
export async function getDaftarBatchStok(filter?: {
  idBuah?: number;
  statusBatch?: StatusBatch;
  limit?: number;
}): Promise<BatchStok[]> {
  return ambilDaftarBatchStok(filter);
}

// [AI] prompt: "Ambil riwayat penerimaan stok masuk."
export async function getDaftarStokMasuk(
  limit?: number
): Promise<StokMasukHeader[]> {
  return ambilDaftarStokMasuk(limit);
}

// [AI] prompt: "Ambil detail satu penerimaan stok masuk atau lempar ErrorTidakDitemukan jika tidak ada."
export async function getDetailStokMasuk(
  idStokMasuk: number
): Promise<StokMasukDetail> {
  const detail = await ambilStokMasukById(idStokMasuk);
  if (!detail) {
    throw new ErrorTidakDitemukan('Data penerimaan stok masuk tidak ditemukan');
  }
  return detail;
}

// [AI] prompt: "Catat penerimaan stok masuk baru beserta batch-batchnya secara atomik di database setelah memvalidasi seluruh buah aktif."
export async function catatStokMasuk(
  idPengguna: number,
  input: BuatStokMasukInput
): Promise<StokMasukDetail> {
  const buahAktifList = await getDaftarBuahAktif();
  const petaBuahAktif = new Set(buahAktifList.map((b) => b.idBuah));

  for (const item of input.items) {
    if (!petaBuahAktif.has(item.idBuah)) {
      throw new ErrorValidasi(
        `Buah dengan ID ${item.idBuah} tidak ditemukan atau sedang nonaktif`
      );
    }
  }

  const totalBiaya = hitungTotalBiayaStokMasuk(input.items);
  const catatanBersih = input.catatan?.trim() ? input.catatan.trim() : null;

  const idStokMasukBaru = await jalankanTransaksiDb(async (tx) => {
    const { idStokMasuk } = await simpanStokMasuk(tx, {
      idPengguna,
      totalBiaya,
      catatan: catatanBersih,
    });

    for (const item of input.items) {
      await simpanBatchStok(tx, {
        idBuah: item.idBuah,
        idStokMasuk,
        jumlahMasukKg: bulatkanBerat(item.jumlahMasukKg),
        hargaBeliPerKg:
          item.hargaBeliPerKg !== undefined && item.hargaBeliPerKg !== null
            ? Math.round(item.hargaBeliPerKg * 100) / 100
            : null,
      });
    }

    return idStokMasuk;
  });

  return getDetailStokMasuk(idStokMasukBaru);
}
