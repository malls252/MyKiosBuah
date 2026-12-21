// [AI] prompt: "Halaman /reset-password yang diakses dari tautan email pengguna untuk mengatur ulang kata sandi."
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { FormResetPassword } from '@/modules/akun/components/FormResetPassword';
import styles from '../auth.module.css';

export const metadata: Metadata = {
  title: 'Atur Ulang Password — MyKiosBuah',
  description: 'Atur ulang kata sandi akun MyKiosBuah melalui tautan verifikasi email',
};

export default function HalamanResetPassword() {
  return (
    <main className={styles.wadahHalaman}>
      <div className={styles.konten}>
        <header className={styles.headerHalaman}>
          <h1 className={styles.judul}>MyKiosBuah</h1>
          <p className={styles.subjudul}>Buat Kata Sandi Baru</p>
        </header>

        <Suspense fallback={<div>Memuat formulir...</div>}>
          <FormResetPassword />
        </Suspense>
      </div>
    </main>
  );
}
