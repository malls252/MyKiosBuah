// [AI] prompt: "Buat src/modules/pesanan/hitung.ts berisi fungsi murni perhitungan subtotal item, biaya antar, dan total pesanan di server."
import type { MetodePengiriman } from './types';

export const TARIF_ANTAR_STANDAR = 10000;
export const BATAS_GRATIS_ONGKIR = 100000;

// [AI] prompt: "Fungsi hitungSubtotalItemPesanan menghitung beratKg * hargaSatuan dengan pembulatan aman ke 2 desimal dalam satuan sen."
export function hitungSubtotalItemPesanan(beratKg: number, hargaSatuan: number): number {
  if (beratKg <= 0) {
    throw new Error('Berat buah harus lebih dari 0 kg');
  }
  if (hargaSatuan < 0) {
    throw new Error('Harga satuan tidak boleh negatif');
  }
  const beratMili = Math.round(beratKg * 1000);
  const hargaSen = Math.round(hargaSatuan * 100);
  const subtotalSen = Math.round((beratMili * hargaSen) / 1000);
  return subtotalSen / 100;
}

// [AI] prompt: "Fungsi hitungBiayaAntar mengembalikan 0 untuk Ambil di Kios atau belanja >= Rp100.000, dan Rp10.000 untuk Diantar di bawah Rp100.000."
export function hitungBiayaAntar(metodePengiriman: MetodePengiriman, subtotalProduk: number): number {
  if (metodePengiriman === 'Ambil di Kios') {
    return 0;
  }
  if (subtotalProduk >= BATAS_GRATIS_ONGKIR) {
    return 0;
  }
  return TARIF_ANTAR_STANDAR;
}

// [AI] prompt: "Fungsi hitungRingkasanPesanan menghitung subtotalProduk, biayaAntar, totalPesanan, dan subtotalPerItem secara presisi."
export function hitungRingkasanPesanan(
  items: Array<{ beratKg: number; hargaSatuan: number }>,
  metodePengiriman: MetodePengiriman
): {
  subtotalPerItem: number[];
  subtotalProduk: number;
  biayaAntar: number;
  totalPesanan: number;
} {
  const subtotalPerItem = items.map((item) =>
    hitungSubtotalItemPesanan(item.beratKg, item.hargaSatuan)
  );
  const totalSen = subtotalPerItem.reduce((acc, val) => acc + Math.round(val * 100), 0);
  const subtotalProduk = totalSen / 100;
  const biayaAntar = hitungBiayaAntar(metodePengiriman, subtotalProduk);
  const totalPesanan = (totalSen + Math.round(biayaAntar * 100)) / 100;

  return {
    subtotalPerItem,
    subtotalProduk,
    biayaAntar,
    totalPesanan,
  };
}
