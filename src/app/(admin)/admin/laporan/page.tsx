// [AI] prompt: "Buat halaman src/app/(admin)/admin/laporan/page.tsx untuk Super Admin melihat laporan penjualan harian dan bulanan."
import React from 'react';
import type { Metadata } from 'next';
import { getSesi } from '@/lib/auth';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { LaporanPenjualanAdmin } from '@/modules/laporan/components/LaporanPenjualanAdmin';

export const metadata: Metadata = {
  title: 'Laporan Penjualan — Super Admin MyKiosBuah',
  description: 'Laporan penjualan harian dan bulanan kios buah untuk Super Admin',
};

export const instant = false;

// [AI] prompt: "Render halaman laporan penjualan Super Admin dengan KerangkaHalaman dan LaporanPenjualanAdmin."
export default async function HalamanLaporanAdmin() {
  const sesi = await getSesi();

  return (
    <KerangkaHalaman
      title="Super Admin"
      peran="admin"
      namaPengguna={sesi?.nama || 'Super Admin'}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'LAPORAN', baris2: 'Penjualan' }}
    >
      <LaporanPenjualanAdmin />
    </KerangkaHalaman>
  );
}
