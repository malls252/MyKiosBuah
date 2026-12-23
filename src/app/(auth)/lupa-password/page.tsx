// [AI] prompt: "Halaman /lupa-password merakit FormLupaPassword dengan tata letak visual selaras halaman login dan registrasi."
import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { FormLupaPassword } from '@/modules/akun/components/FormLupaPassword';
import styles from '../auth.module.css';

export const metadata: Metadata = {
  title: 'Lupa Password — MyKiosBuah',
  description: 'Pulihkan kata sandi akun MyKiosBuah dengan verifikasi email dan nomor HP terdaftar',
};

export default function HalamanLupaPassword() {
  return (
    <main className={styles.wadahHalaman}>
      <div className={styles.konten}>
        <header className={styles.headerHalaman}>
          <Image
            src="/logo-mykiosbuah.png"
            alt="MyKiosBuah"
            width={136}
            height={136}
            priority
            className={styles.logo}
          />
          <h1 className={styles.srOnly}>MyKiosBuah</h1>
          <p className={styles.subjudul}>Atur Ulang Kata Sandi</p>
        </header>

        <FormLupaPassword />
      </div>
    </main>
  );
}
