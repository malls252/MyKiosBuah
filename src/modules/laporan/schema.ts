// [AI] prompt: "Buat validasi Zod untuk parameter query laporan penjualan harian dan bulanan."
import { z } from 'zod';
import { validasiBulanYm, validasiTanggalYmd } from './hitung';

export const skemaQueryLaporan = z
  .object({
    mode: z.enum(['harian', 'bulanan']).default('harian'),
    tanggal: z
      .string()
      .optional()
      .refine((v) => v === undefined || validasiTanggalYmd(v), {
        message: 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.',
      }),
    bulan: z
      .string()
      .optional()
      .refine((v) => v === undefined || validasiBulanYm(v), {
        message: 'Format bulan tidak valid. Gunakan YYYY-MM.',
      }),
  });

export type QueryLaporanInput = z.infer<typeof skemaQueryLaporan>;
