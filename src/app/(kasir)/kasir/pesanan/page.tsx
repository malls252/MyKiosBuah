// [AI] prompt: "Buat halaman src/app/(kasir)/kasir/pesanan/page.tsx untuk Kasir mengelola pesanan online masuk dan pengantaran."
import React from 'react';
import type { Metadata } from 'next';
import { getSesi } from '@/lib/auth';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { KelolaPesanan } from '@/modules/pesanan/components/KelolaPesanan';

export const metadata: Metadata = {
  title: 'Pesanan Online — Kasir MyKiosBuah',
  description: 'Daftar dan pembaruan status pesanan online untuk Kasir',
};

export const instant = false;

// [AI] prompt: "Render halaman kelola pesanan online untuk Kasir."
export default async function HalamanPesananKasir() {
  const sesi = await getSesi();

  return (
    <KerangkaHalaman
      title="Pesanan Online"
      peran="kasir"
      namaPengguna={sesi?.nama}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'ONLINE', baris2: 'Pesanan' }}
    >
      <KelolaPesanan />
    </KerangkaHalaman>
  );
}
