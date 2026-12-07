// [AI] prompt: "Buat src/modules/stok/types.ts berisi tipe TypeScript untuk modul Stok Masuk, Batch Stok, dan Ringkasan Stok Buah."

import type { StatusBatch } from '@/modules/fifo/types';

export interface RingkasanStokBuah {
  idBuah: number;
  namaBuah: string;
  namaKategori: string;
  simbolSatuan: string;
  hargaPerKg: number;
  stokMinimum: number;
  totalStokKg: number;
  jumlahBatchAktif: number;
  stokMenipis: boolean;
  aktif: boolean;
}

export interface BatchStok {
  idBatch: number;
  idBuah: number;
  namaBuah: string;
  simbolSatuan: string;
  idStokMasuk: number;
  tanggalMasuk: string;
  catatanMasuk: string | null;
  jumlahMasukKg: number;
  sisaKg: number;
  hargaBeliPerKg: number | null;
  statusBatch: StatusBatch;
}

export interface StokMasukHeader {
  idStokMasuk: number;
  idPengguna: number;
  namaPengguna: string;
  tanggalMasuk: string;
  totalBiaya: number | null;
  catatan: string | null;
  jumlahBatch: number;
  totalKg: number;
}

export interface StokMasukDetail extends StokMasukHeader {
  batch: BatchStok[];
}

export interface ItemStokMasukInput {
  idBuah: number;
  jumlahMasukKg: number;
  hargaBeliPerKg?: number | null;
}

export interface BuatStokMasukInput {
  catatan?: string | null;
  items: ItemStokMasukInput[];
}
