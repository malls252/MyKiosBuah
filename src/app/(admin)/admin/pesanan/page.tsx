// [AI] prompt: "Buat halaman src/app/(admin)/admin/pesanan/page.tsx untuk merakit KerangkaHalaman dan KelolaPesananAdmin modul Pesanan Online."
import React from 'react';
import type { Metadata } from 'next';
import { getSesi } from '@/lib/auth';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { KelolaPesananAdmin } from '@/modules/pesanan/components/KelolaPesananAdmin';

export const metadata: Metadata = {
  title: 'Kelola Pesanan Online — MyKiosBuah',
  description: 'Daftar dan pembaruan status pesanan online untuk Super Admin',
};

export const dynamic = 'force-dynamic';

// [AI] prompt: "Render halaman kelola pesanan online untuk Super Admin."
export default async function HalamanPesananAdmin() {
  const sesi = await getSesi();

  return (
    <KerangkaHalaman
      title="Super Admin"
      peran="admin"
      namaPengguna={sesi?.nama || 'Super Admin'}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'ONLINE', baris2: 'Pesanan' }}
    >
      <KelolaPesananAdmin />
    </KerangkaHalaman>
  );
}
