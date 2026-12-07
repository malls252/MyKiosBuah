// [AI] prompt: "Buat src/modules/fifo/types.ts berisi definisi tipe TypeScript untuk alokasi stok FIFO (BatchTersedia, AlokasiBatchItem, AlokasiFifoParams)."

export type StatusBatch = 'Tersedia' | 'Habis';

export interface BatchTersedia {
  idBatch: number;
  sisaKg: number;
}

export interface AlokasiBatchItem {
  idBatch: number;
  jumlahKeluarKg: number;
  sisaBaruKg: number;
  statusBaru: StatusBatch;
}

export interface AlokasiFifoParams {
  idBuah: number;
  beratKg: number;
  idDetailTransaksi?: number;
  idDetailPesanan?: number;
}
