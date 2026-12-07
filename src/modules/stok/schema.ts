// [AI] prompt: "Buat src/modules/stok/schema.ts menggunakan Zod untuk validasi input penerimaan stok masuk (items minimal 1, jumlahMasukKg > 0, hargaBeliPerKg >= 0 opsional, catatan maks 255 karakter)."

import { z } from 'zod';

export const skemaItemStokMasuk = z.object({
  idBuah: z
    .number({ error: 'Buah wajib dipilih' })
    .int('ID buah tidak valid')
    .positive('ID buah harus bernilai positif'),
  jumlahMasukKg: z
    .number({ error: 'Jumlah masuk (kg) wajib berupa angka' })
    .positive('Jumlah masuk harus lebih dari 0 kg')
    .max(100000, 'Jumlah masuk maksimal 100.000 kg per batch'),
  hargaBeliPerKg: z
    .number({ error: 'Harga beli per kg harus berupa angka' })
    .min(0, 'Harga beli per kg tidak boleh negatif')
    .max(10000000, 'Harga beli per kg melebihi batas wajar')
    .nullable()
    .optional(),
});

export const skemaBuatStokMasuk = z.object({
  catatan: z
    .string({ error: 'Catatan harus berupa teks' })
    .trim()
    .max(255, 'Catatan maksimal 255 karakter')
    .nullable()
    .optional(),
  items: z
    .array(skemaItemStokMasuk, { error: 'Daftar item stok masuk wajib diisi' })
    .min(1, 'Minimal harus ada 1 item buah yang diterima')
    .max(50, 'Maksimal 50 item dalam satu penerimaan stok'),
});

export type InputBuatStokMasuk = z.infer<typeof skemaBuatStokMasuk>;
