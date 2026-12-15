// [AI] prompt: "Buat src/modules/pesanan/lib/keranjang.ts untuk menyimpan dan menyinkronkan keranjang belanja Pembeli di localStorage, mendukung pembelian per kg maupun per biji."
export type ModeBeli = 'kg' | 'biji';

export interface ItemKeranjang {
  idBuah: number;
  namaBuah: string;
  namaKategori: string;
  hargaPerKg: number;
  simbolSatuan: string;
  beratKg: number;
  modeBeli?: ModeBeli;
  jumlahBiji?: number;
  beratPerBijiKg?: number;
}

const KUNCI_KERANJANG = 'mykiosbuah_keranjang_v1';

// [AI] prompt: "Baca daftar item keranjang dari localStorage secara aman."
export function bacaKeranjang(): ItemKeranjang[] {
  if (typeof window === 'undefined') return [];
  try {
    const mentah = window.localStorage.getItem(KUNCI_KERANJANG);
    if (!mentah) return [];
    const parsed = JSON.parse(mentah);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// [AI] prompt: "Simpan daftar item keranjang ke localStorage dan pancarkan event sinkronisasi."
export function simpanKeranjang(items: ItemKeranjang[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KUNCI_KERANJANG, JSON.stringify(items));
  window.dispatchEvent(new Event('keranjang-berubah'));
}

// [AI] prompt: "Kosongkan keranjang belanja setelah pesanan berhasil dibuat."
export function kosongkanKeranjang(): void {
  simpanKeranjang([]);
}
