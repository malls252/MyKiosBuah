// [AI] prompt: "Buat src/modules/pesanan/schema.ts berisi skema validasi Zod untuk pembuatan pesanan online, perubahan status pesanan, dan filter daftar pesanan."
import { z } from 'zod';

// [AI] prompt: "Validasi item pesanan: idBuah bilangan bulat positif, beratKg > 0 maksimal 999 dengan paling banyak 3 angka di belakang koma."
const skemaItemPesanan = z.object({
  idBuah: z
    .number({ message: 'ID buah harus berupa angka' })
    .int('ID buah harus bilangan bulat')
    .positive('ID buah harus lebih dari 0'),
  beratKg: z
    .number({ message: 'Berat buah harus berupa angka' })
    .gt(0, 'Berat harus lebih dari 0 kg')
    .max(999, 'Berat maksimal 999 kg per item')
    .refine((nilai) => Math.round(nilai * 1000) === nilai * 1000 || Number(nilai.toFixed(3)) === nilai, {
      message: 'Berat maksimal 3 angka di belakang koma',
    }),
});

// [AI] prompt: "Skema validasi POST /api/pesanan dengan aturan pengiriman Diantar wajib alamatKirim minimal 10 karakter dan tidak boleh ada idBuah duplikat."
export const skemaBuatPesanan = z
  .object({
    item: z
      .array(skemaItemPesanan, { message: 'Daftar item pesanan harus berupa array' })
      .min(1, 'Keranjang pesanan minimal berisi 1 jenis buah')
      .max(50, 'Maksimal 50 jenis buah dalam satu pesanan')
      .refine(
        (items) => {
          const ids = items.map((i) => i.idBuah);
          return new Set(ids).size === ids.length;
        },
        { message: 'Buah yang sama tidak boleh muncul dua kali, gabungkan beratnya' }
      ),
    metodePengiriman: z.enum(['Diantar', 'Ambil di Kios'], {
      message: 'Metode pengiriman harus Diantar atau Ambil di Kios',
    }),
    alamatKirim: z
      .string()
      .trim()
      .max(255, 'Alamat kirim maksimal 255 karakter')
      .optional(),
    tujuanLat: z
      .number({ message: 'Koordinat latitude harus berupa angka' })
      .min(-90, 'Latitude tidak valid')
      .max(90, 'Latitude tidak valid')
      .optional()
      .nullable(),
    tujuanLng: z
      .number({ message: 'Koordinat longitude harus berupa angka' })
      .min(-180, 'Longitude tidak valid')
      .max(180, 'Longitude tidak valid')
      .optional()
      .nullable(),
    metodeBayar: z.enum(['Tunai', 'QRIS'], {
      message: 'Metode bayar harus Tunai atau QRIS',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.metodePengiriman === 'Diantar') {
      const alamat = data.alamatKirim?.trim() ?? '';
      if (alamat.length < 10) {
        ctx.addIssue({
          code: 'custom',
          path: ['alamatKirim'],
          message: 'Alamat pengiriman wajib diisi minimal 10 karakter untuk pengiriman Diantar',
        });
      }
    }
  });

// [AI] prompt: "Skema validasi PATCH /api/pesanan/[id] untuk mengubah status pesanan dan koordinat awal kurir."
export const skemaUbahStatusPesanan = z.object({
  statusPesanan: z.enum(['Sedang Disiapkan', 'Sedang Diantar', 'Selesai'], {
    message: 'Status pesanan tidak valid',
  }),
  kurirLat: z.number().min(-90).max(90).optional().nullable(),
  kurirLng: z.number().min(-180).max(180).optional().nullable(),
});

// [AI] prompt: "Skema validasi PATCH /api/pesanan/[id]/lokasi untuk pembaruan posisi GPS live pengantar."
export const skemaUpdateLokasiKurir = z.object({
  lat: z
    .number({ message: 'Latitude wajib berupa angka' })
    .min(-90, 'Latitude tidak valid')
    .max(90, 'Latitude tidak valid'),
  lng: z
    .number({ message: 'Longitude wajib berupa angka' })
    .min(-180, 'Longitude tidak valid')
    .max(180, 'Longitude tidak valid'),
});

export type InputBuatPesanan = z.infer<typeof skemaBuatPesanan>;
export type InputUbahStatusPesanan = z.infer<typeof skemaUbahStatusPesanan>;
export type InputUpdateLokasiKurir = z.infer<typeof skemaUpdateLokasiKurir>;
