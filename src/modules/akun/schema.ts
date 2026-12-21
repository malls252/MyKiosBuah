// [AI] prompt: Import pustaka validasi Zod untuk pembuatan skema input modul akun
import { z } from 'zod';

// [AI] prompt: Skema pembantu untuk validasi nama, email, password, nomor telepon, dan alamat dengan pesan bahasa Indonesia
const skemaNama = z
  .string({ message: 'Nama wajib diisi' })
  .max(100, 'Nama maksimal 100 karakter')
  .refine((val) => val.trim().length > 0, 'Nama tidak boleh kosong atau hanya berisi spasi')
  .refine((val) => val.trim().length >= 2, 'Nama minimal 2 karakter')
  .transform((val) => val.trim());

const skemaEmail = z
  .string({ message: 'Email wajib diisi' })
  .max(100, 'Email maksimal 100 karakter')
  .transform((val) => val.trim().toLowerCase())
  .pipe(
    z
      .string()
      .min(1, 'Email wajib diisi')
      .email('Format email tidak valid')
      .max(100, 'Email maksimal 100 karakter')
  );

const skemaPasswordRegistrasi = z
  .string({ message: 'Password wajib diisi' })
  .min(8, 'Password minimal 8 karakter')
  .max(72, 'Password maksimal 72 karakter')
  .regex(/[A-Za-z]/, 'Password harus mengandung huruf')
  .regex(/[0-9]/, 'Password harus mengandung angka');

const skemaNoTelepon = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^\+?[0-9]{8,20}$/.test(val),
    'Nomor telepon harus berupa 8-20 digit angka (boleh diawali +)'
  )
  .optional()
  .nullable()
  .transform((val) => (val === '' ? null : val ?? null));

const skemaAlamat = z
  .string()
  .trim()
  .max(255, 'Alamat maksimal 255 karakter')
  .optional()
  .nullable()
  .transform((val) => (val === '' ? null : val ?? null));

const skemaLatitude = z
  .number({ message: 'Latitude harus berupa angka' })
  .min(-90, 'Latitude tidak valid')
  .max(90, 'Latitude tidak valid')
  .optional()
  .nullable();

const skemaLongitude = z
  .number({ message: 'Longitude harus berupa angka' })
  .min(-180, 'Longitude tidak valid')
  .max(180, 'Longitude tidak valid')
  .optional()
  .nullable();

// [AI] prompt: Skema validasi login (email format email/trim/huruf kecil/maks 100 dan password maks 72)
export const skemaLogin = z.object({
  email: skemaEmail,
  password: z
    .string({ message: 'Password wajib diisi' })
    .min(1, 'Password wajib diisi')
    .max(72, 'Password maksimal 72 karakter'),
});

// [AI] prompt: Skema validasi registrasi pembeli (nama, email, password kuat, noTelepon opsional, alamat opsional)
export const skemaRegistrasi = z.object({
  nama: skemaNama,
  email: skemaEmail,
  password: skemaPasswordRegistrasi,
  noTelepon: skemaNoTelepon,
  alamat: skemaAlamat,
});

// [AI] prompt: Skema validasi pembuatan akun kasir oleh Super Admin (tanpa alamat)
export const skemaBuatAkunKasir = z.object({
  nama: skemaNama,
  email: skemaEmail,
  password: skemaPasswordRegistrasi,
  noTelepon: skemaNoTelepon,
});

// [AI] prompt: Skema validasi perubahan akun kasir (nama, noTelepon, dan password baru opsional)
export const skemaUbahAkunKasir = z.object({
  nama: skemaNama.optional(),
  noTelepon: skemaNoTelepon,
  passwordBaru: skemaPasswordRegistrasi.optional(),
  password: skemaPasswordRegistrasi.optional(),
});

// [AI] prompt: Skema validasi perubahan profil pengguna (nama wajib, noTelepon, alamat, dan koordinat lokasi opsional)
export const skemaUbahProfil = z.object({
  nama: skemaNama,
  noTelepon: skemaNoTelepon,
  alamat: skemaAlamat,
  latitude: skemaLatitude,
  longitude: skemaLongitude,
});

// [AI] prompt: Skema validasi perubahan status aktif akun pengguna
export const skemaSetAktif = z.object({
  aktif: z.boolean({ message: 'Status aktif wajib diisi' }),
});

// [AI] prompt: Fungsi normalisasi nomor telepon ke awalan 0 agar 08xx, 628xx, dan +628xx konsisten saat pencocokan
export function normalisasiNoTelepon(nilai: string): string {
  const digit = nilai.replace(/\D/g, '');
  if (digit.startsWith('62')) {
    return `0${digit.slice(2)}`;
  }
  return digit;
}

// [AI] prompt: Skema validasi permintaan lupa password berdasarkan email dan nomor HP terdaftar
export const skemaLupaPassword = z.object({
  email: skemaEmail,
  noTelepon: z
    .string({ message: 'Nomor HP terdaftar wajib diisi' })
    .trim()
    .min(8, 'Nomor HP minimal 8 digit')
    .max(20, 'Nomor HP maksimal 20 digit')
    .refine((val) => /^\+?[0-9\s-]{8,20}$/.test(val), 'Format nomor HP tidak valid'),
});

// [AI] prompt: Skema validasi penyelesaian reset password memakai token satu kali pakai dan password baru yang kuat
export const skemaResetPassword = z.object({
  token: z
    .string({ message: 'Token reset password wajib diisi' })
    .trim()
    .min(32, 'Token reset password tidak valid')
    .max(128, 'Token reset password tidak valid'),
  passwordBaru: skemaPasswordRegistrasi,
});

// [AI] prompt: Tipe TypeScript hasil inferensi skema Zod untuk digunakan di service dan handler
export type LoginInput = z.infer<typeof skemaLogin>;
export type RegistrasiInput = z.infer<typeof skemaRegistrasi>;
export type BuatAkunKasirInput = z.infer<typeof skemaBuatAkunKasir>;
export type UbahAkunKasirInput = z.infer<typeof skemaUbahAkunKasir>;
export type UbahProfilInput = z.infer<typeof skemaUbahProfil>;
export type SetAktifInput = z.infer<typeof skemaSetAktif>;
export type LupaPasswordInput = z.infer<typeof skemaLupaPassword>;
export type ResetPasswordInput = z.infer<typeof skemaResetPassword>;
