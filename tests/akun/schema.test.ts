// [AI] prompt: Pengujian unit Vitest untuk schema.ts modul akun: validasi skemaRegistrasi batas panjang nama, spasi, format email, kompleksitas password, nomor telepon, dan karakter tanda kutip
import { describe, it, expect } from 'vitest';
import {
  normalisasiNoTelepon,
  skemaLupaPassword,
  skemaRegistrasi,
  skemaResetPassword,
} from '@/modules/akun/schema';

describe('Skema Validasi Registrasi (schema.ts)', () => {
  const dataValid = {
    nama: 'Ahmad Dahlan',
    email: 'ahmad@example.com',
    password: 'PasswordRahasia123',
    noTelepon: '08123456789',
    alamat: 'Jl. Merdeka No. 45, Pasuruan',
  };

  // [AI] prompt: Tes menerima data registrasi yang valid
  it('harus menerima input data registrasi yang valid', () => {
    const hasil = skemaRegistrasi.safeParse(dataValid);
    expect(hasil.success).toBe(true);
  });

  // [AI] prompt: Tes menolak nama kosong
  it('harus menolak nama yang kosong', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      nama: '',
    });
    expect(hasil.success).toBe(false);
  });

  // [AI] prompt: Tes menolak nama yang hanya berisi karakter spasi
  it('harus menolak nama yang hanya berisi spasi', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      nama: '     ',
    });
    expect(hasil.success).toBe(false);
  });

  // [AI] prompt: Tes menolak format email tanpa simbol @
  it('harus menolak email tanpa simbol @', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      email: 'emailtanpaat.com',
    });
    expect(hasil.success).toBe(false);
  });

  // [AI] prompt: Tes menolak password yang kurang dari 8 karakter (contoh: 7 karakter)
  it('harus menolak password dengan panjang 7 karakter', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      password: 'Pass123', // 7 karakter
    });
    expect(hasil.success).toBe(false);
  });

  // [AI] prompt: Tes menolak password tanpa angka
  it('harus menolak password yang tidak mengandung karakter angka', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      password: 'HanyaHurufSaja',
    });
    expect(hasil.success).toBe(false);
  });

  // [AI] prompt: Tes menolak nomor telepon yang mengandung karakter huruf
  it('harus menolak nomor telepon yang memuat karakter huruf', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      noTelepon: '0812abc3456',
    });
    expect(hasil.success).toBe(false);
  });

  // [AI] prompt: Tes nama berisi tanda kutip tunggal (O'Neil) harus lolos validasi
  it('harus menerima nama yang mengandung tanda kutip tunggal seperti O\'Neil', () => {
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      nama: "O'Neil Kevin",
    });
    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(hasil.data.nama).toBe("O'Neil Kevin");
    }
  });

  // [AI] prompt: Tes menolak nama dengan panjang 5000 karakter
  it('harus menolak nama dengan panjang 5000 karakter karena batas maksimal 100', () => {
    const namaEkstrem = 'A'.repeat(5000);
    const hasil = skemaRegistrasi.safeParse({
      ...dataValid,
      nama: namaEkstrem,
    });
    expect(hasil.success).toBe(false);
  });
});

describe('Skema Lupa & Reset Password (schema.ts)', () => {
  it('menormalkan format nomor HP +62, 62, spasi/tanda hubung menjadi awalan 0', () => {
    expect(normalisasiNoTelepon('+62 812-0000-0004')).toBe('081200000004');
    expect(normalisasiNoTelepon('6281200000004')).toBe('081200000004');
    expect(normalisasiNoTelepon('081200000004')).toBe('081200000004');
  });

  it('menerima input email & noTelepon valid pada skemaLupaPassword dan menolak format salah', () => {
    expect(
      skemaLupaPassword.safeParse({
        email: 'budi.santoso@mail.test',
        noTelepon: '081200000004',
      }).success
    ).toBe(true);

    expect(
      skemaLupaPassword.safeParse({
        email: 'bukan-email',
        noTelepon: '081200000004',
      }).success
    ).toBe(false);

    expect(
      skemaLupaPassword.safeParse({
        email: 'budi.santoso@mail.test',
        noTelepon: '123',
      }).success
    ).toBe(false);
  });

  it('memvalidasi token dan kekuatan password baru pada skemaResetPassword', () => {
    const tokenValid = 'a'.repeat(64);
    expect(
      skemaResetPassword.safeParse({
        token: tokenValid,
        passwordBaru: 'PasswordBaru123!',
      }).success
    ).toBe(true);

    expect(
      skemaResetPassword.safeParse({
        token: 'pendek',
        passwordBaru: 'PasswordBaru123!',
      }).success
    ).toBe(false);

    expect(
      skemaResetPassword.safeParse({
        token: tokenValid,
        passwordBaru: 'lemah',
      }).success
    ).toBe(false);
  });
});
