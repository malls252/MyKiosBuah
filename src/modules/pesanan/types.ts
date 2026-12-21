// [AI] prompt: "Buat src/modules/pesanan/types.ts berisi tipe data modul Pesanan Online (MetodePengiriman, MetodeBayar, StatusPesanan, ItemPesananInput, BuatPesananInput, UbahStatusPesananInput, DetailPesananItem, Pesanan)."
export type MetodePengiriman = 'Diantar' | 'Ambil di Kios';
export type MetodeBayar = 'Tunai' | 'QRIS';
export type StatusPesanan = 'Sedang Disiapkan' | 'Sedang Diantar' | 'Selesai';

export interface ItemPesananInput {
  idBuah: number;
  beratKg: number;
}

export interface BuatPesananInput {
  item: ItemPesananInput[];
  metodePengiriman: MetodePengiriman;
  alamatKirim?: string;
  tujuanLat?: number | null;
  tujuanLng?: number | null;
  metodeBayar: MetodeBayar;
}

export interface UbahStatusPesananInput {
  statusPesanan: StatusPesanan;
  kurirLat?: number | null;
  kurirLng?: number | null;
}

export interface DetailPesananItem {
  idDetailPesanan: number;
  idBuah: number;
  namaBuah: string;
  simbolSatuan: string;
  beratKg: number;
  hargaSatuan: number;
  subtotal: number;
}

export interface Pesanan {
  idPesanan: number;
  idPengguna: number;
  namaPembeli: string;
  noTeleponPembeli: string | null;
  tanggalPesanan: string;
  metodePengiriman: MetodePengiriman;
  alamatKirim: string | null;
  tujuanLat: number | null;
  tujuanLng: number | null;
  kurirLat: number | null;
  kurirLng: number | null;
  lokasiDiperbaruiPada: string | null;
  biayaAntar: number;
  metodeBayar: MetodeBayar;
  statusPesanan: StatusPesanan;
  subtotalProduk: number;
  totalPesanan: number;
  item: DetailPesananItem[];
}

export interface InfoLokasiPesanan {
  idPesanan: number;
  statusPesanan: StatusPesanan;
  metodePengiriman: MetodePengiriman;
  alamatKirim: string | null;
  tujuanLat: number | null;
  tujuanLng: number | null;
  kurirLat: number | null;
  kurirLng: number | null;
  lokasiDiperbaruiPada: string | null;
}
