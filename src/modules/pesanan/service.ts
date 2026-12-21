// [AI] prompt: "Buat src/modules/pesanan/service.ts berisi logika bisnis modul Pesanan Online (buatPesanan, daftarPesanan, detailPesanan, ubahStatusPesanan, batalkanPesanan) dengan mengambil harga resmi dari modul master."
import { jalankanTransaksiDb } from '@/lib/db';
import type { PayloadSesi } from '@/lib/jwt';
import {
  ErrorBentrok,
  ErrorDilarang,
  ErrorTidakDitemukan,
  ErrorValidasi,
} from '@/lib/errors';
import { getDaftarBuahAktif } from '@/modules/master/service';
import { KOORDINAT_KIOS } from './lib/lokasi';
import { hitungRingkasanPesanan } from './hitung';
import {
  ambilDaftarPesanan,
  ambilPesananById,
  hapusPesananDb,
  perbaruiLokasiKurirDb,
  simpanDetailPesanan,
  simpanPesanan,
  ubahStatusPesananDb,
} from './repository';
import type { BuatPesananInput, InfoLokasiPesanan, Pesanan, StatusPesanan } from './types';

// [AI] prompt: "Fungsi buatPesanan mengambil harga resmi buah aktif dari modul master, menghitung subtotal/biaya antar/total di server, lalu menyimpan pesanan dan detailnya dalam transaksi."
export async function buatPesanan(idPengguna: number, input: BuatPesananInput): Promise<Pesanan> {
  const buahAktifList = await getDaftarBuahAktif();
  const petaBuah = new Map(buahAktifList.map((b) => [b.idBuah, b]));

  const itemDenganHarga = input.item.map((item) => {
    const buah = petaBuah.get(item.idBuah);
    if (!buah) {
      throw new ErrorValidasi(`Buah dengan ID ${item.idBuah} tidak tersedia atau sedang nonaktif`);
    }
    return {
      idBuah: item.idBuah,
      beratKg: item.beratKg,
      hargaSatuan: buah.hargaPerKg,
    };
  });

  const ringkasan = hitungRingkasanPesanan(itemDenganHarga, input.metodePengiriman);
  const alamatKirim =
    input.metodePengiriman === 'Diantar' ? (input.alamatKirim?.trim() ?? null) : null;
  const tujuanLat =
    input.metodePengiriman === 'Diantar' ? (input.tujuanLat ?? null) : null;
  const tujuanLng =
    input.metodePengiriman === 'Diantar' ? (input.tujuanLng ?? null) : null;

  const idPesananBaru = await jalankanTransaksiDb(async (client) => {
    const { idPesanan } = await simpanPesanan(client, {
      idPengguna,
      metodePengiriman: input.metodePengiriman,
      alamatKirim,
      tujuanLat,
      tujuanLng,
      biayaAntar: ringkasan.biayaAntar,
      metodeBayar: input.metodeBayar,
      totalPesanan: ringkasan.totalPesanan,
    });

    for (let i = 0; i < itemDenganHarga.length; i++) {
      const item = itemDenganHarga[i];
      await simpanDetailPesanan(client, {
        idPesanan,
        idBuah: item.idBuah,
        beratKg: item.beratKg,
        hargaSatuan: item.hargaSatuan,
        subtotal: ringkasan.subtotalPerItem[i],
      });
    }

    return idPesanan;
  });

  const pesananLengkap = await ambilPesananById(idPesananBaru);
  if (!pesananLengkap) {
    throw new ErrorTidakDitemukan('Pesanan yang baru dibuat tidak ditemukan');
  }

  return pesananLengkap;
}

// [AI] prompt: "Fungsi daftarPesanan menampilkan pesanan milik sendiri untuk Pembeli atau seluruh pesanan untuk Super Admin/Kasir."
export async function daftarPesanan(
  sesi: PayloadSesi,
  opsi?: {
    status?: StatusPesanan;
    cari?: string;
    halaman?: number;
    limit?: number;
  }
): Promise<Pesanan[]> {
  const limit = Math.min(Math.max(opsi?.limit ?? 30, 1), 50);
  const halaman = Math.max(opsi?.halaman ?? 1, 1);
  const offset = (halaman - 1) * limit;

  return ambilDaftarPesanan({
    idPengguna: sesi.peran === 'Pembeli' ? sesi.idPengguna : undefined,
    status: opsi?.status,
    cari: opsi?.cari,
    limit,
    offset,
  });
}

// [AI] prompt: "Fungsi detailPesanan memeriksa kepemilikan pesanan bila diakses oleh Pembeli."
export async function detailPesanan(idPesanan: number, sesi: PayloadSesi): Promise<Pesanan> {
  const pesanan = await ambilPesananById(idPesanan);
  if (!pesanan) {
    throw new ErrorTidakDitemukan('Pesanan tidak ditemukan');
  }

  if (sesi.peran === 'Pembeli' && pesanan.idPengguna !== sesi.idPengguna) {
    throw new ErrorDilarang('Anda tidak dapat melihat pesanan milik pengguna lain');
  }

  return pesanan;
}

// [AI] prompt: "Fungsi ubahStatusPesanan memvalidasi transisi status, aturan database, dan menyetel koordinat awal kurir saat pengantaran dimulai."
export async function ubahStatusPesanan(
  idPesanan: number,
  statusBaru: StatusPesanan,
  koordinatAwal?: { lat?: number | null; lng?: number | null }
): Promise<Pesanan> {
  const pesanan = await ambilPesananById(idPesanan);
  if (!pesanan) {
    throw new ErrorTidakDitemukan('Pesanan tidak ditemukan');
  }

  if (pesanan.statusPesanan === 'Selesai' && statusBaru !== 'Selesai') {
    throw new ErrorBentrok('Pesanan yang sudah selesai tidak dapat diubah statusnya');
  }

  if (pesanan.metodePengiriman === 'Ambil di Kios' && statusBaru === 'Sedang Diantar') {
    throw new ErrorValidasi(
      'Pesanan dengan metode Ambil di Kios tidak dapat berstatus Sedang Diantar'
    );
  }

  const koordinatKurir =
    statusBaru === 'Sedang Diantar'
      ? {
          lat: koordinatAwal?.lat ?? KOORDINAT_KIOS.lat,
          lng: koordinatAwal?.lng ?? KOORDINAT_KIOS.lng,
        }
      : null;

  await ubahStatusPesananDb(idPesanan, statusBaru, koordinatKurir);
  const terbaru = await ambilPesananById(idPesanan);
  if (!terbaru) {
    throw new ErrorTidakDitemukan('Pesanan tidak ditemukan setelah pembaruan');
  }
  return terbaru;
}

// [AI] prompt: "Ambil data lokasi live pengantaran untuk Pembeli pemilik pesanan atau Admin/Kasir."
export async function ambilLokasiPesanan(
  idPesanan: number,
  sesi: PayloadSesi
): Promise<InfoLokasiPesanan> {
  const pesanan = await detailPesanan(idPesanan, sesi);
  return {
    idPesanan: pesanan.idPesanan,
    statusPesanan: pesanan.statusPesanan,
    metodePengiriman: pesanan.metodePengiriman,
    alamatKirim: pesanan.alamatKirim,
    tujuanLat: pesanan.tujuanLat,
    tujuanLng: pesanan.tujuanLng,
    kurirLat: pesanan.kurirLat,
    kurirLng: pesanan.kurirLng,
    lokasiDiperbaruiPada: pesanan.lokasiDiperbaruiPada,
  };
}

// [AI] prompt: "Perbarui posisi GPS live kurir hanya untuk pesanan Diantar yang berstatus Sedang Diantar."
export async function perbaruiLokasiKurir(
  idPesanan: number,
  lat: number,
  lng: number
): Promise<InfoLokasiPesanan> {
  const pesanan = await ambilPesananById(idPesanan);
  if (!pesanan) {
    throw new ErrorTidakDitemukan('Pesanan tidak ditemukan');
  }
  if (pesanan.metodePengiriman !== 'Diantar') {
    throw new ErrorValidasi('Pelacakan lokasi hanya berlaku untuk metode Diantar');
  }
  if (pesanan.statusPesanan !== 'Sedang Diantar') {
    throw new ErrorBentrok('Lokasi kurir hanya dapat diperbarui saat pesanan Sedang Diantar');
  }
  const diperbarui = await perbaruiLokasiKurirDb(idPesanan, lat, lng);
  if (!diperbarui) {
    throw new ErrorTidakDitemukan('Pesanan tidak ditemukan');
  }
  return diperbarui;
}

// [AI] prompt: "Fungsi batalkanPesanan mengizinkan Pembeli atau Super Admin membatalkan pesanan yang masih berstatus Sedang Disiapkan."
export async function batalkanPesanan(idPesanan: number, sesi: PayloadSesi): Promise<{ idPesanan: number }> {
  const pesanan = await ambilPesananById(idPesanan);
  if (!pesanan) {
    throw new ErrorTidakDitemukan('Pesanan tidak ditemukan');
  }

  if (sesi.peran === 'Pembeli' && pesanan.idPengguna !== sesi.idPengguna) {
    throw new ErrorDilarang('Anda tidak dapat membatalkan pesanan milik pengguna lain');
  }

  if (pesanan.statusPesanan !== 'Sedang Disiapkan') {
    throw new ErrorBentrok(
      'Pesanan hanya dapat dibatalkan saat masih berstatus Sedang Disiapkan'
    );
  }

  await jalankanTransaksiDb(async (client) => {
    await hapusPesananDb(client, idPesanan);
  });

  return { idPesanan };
}
