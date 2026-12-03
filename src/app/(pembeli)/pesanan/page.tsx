// [AI] prompt: "Buat halaman src/app/(pembeli)/pesanan/page.tsx untuk merakit KerangkaHalaman dan DaftarPesananPembeli modul Pesanan Online."
import React from 'react';
import type { Metadata } from 'next';
import { getSesi } from '@/lib/auth';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { DaftarPesananPembeli } from '@/modules/pesanan/components/DaftarPesananPembeli';

export const metadata: Metadata = {
  title: 'Pesanan Saya — MyKiosBuah',
  description: 'Pantau status dan detail pesanan buah online MyKiosBuah',
};

export const dynamic = 'force-dynamic';

// [AI] prompt: "Render halaman daftar pesanan Pembeli dengan KerangkaHalaman dan komponen DaftarPesananPembeli."
export default async function HalamanPesananPembeli() {
  const sesi = await getSesi();

  return (
    <KerangkaHalaman
      title="Pesanan Saya"
      peran="pembeli"
      namaPengguna={sesi?.nama || 'Pelanggan'}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'STATUS', baris2: 'Pesanan' }}
    >
      <DaftarPesananPembeli />
    </KerangkaHalaman>
  );
}
