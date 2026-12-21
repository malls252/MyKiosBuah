// [AI] prompt: "Buat wrapper PetaLokasi.tsx yang memuat PetaLokasiClient secara dinamis dengan ssr: false agar aman di Next.js App Router."
'use client';

import dynamic from 'next/dynamic';
import type { PetaLokasiProps } from './PetaLokasiClient';
import styles from './PetaLokasi.module.css';

export const PetaLokasi = dynamic<PetaLokasiProps>(
  () => import('./PetaLokasiClient').then((mod) => mod.PetaLokasiClient),
  {
    ssr: false,
    loading: () => <div className={styles.loadingPeta}>Memuat peta interaktif...</div>,
  }
);
