// [AI] prompt: "Halaman /reset-password merakit FormResetPassword di dalam Suspense saat pengguna membuka tautan dari email."
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { FormResetPassword } from '@/modules/akun/components/FormResetPassword';
import styles from '../auth.module.css';

export const metadata: Metadata = {
  title: 'Atur Ulang Password — MyKiosBuah',
  description: 'Buat kata sandi baru untuk akun MyKiosBuah melalui tautan email',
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
