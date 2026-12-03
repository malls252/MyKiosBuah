// [AI] prompt: "Perbarui src/app/(pembeli)/katalog/page.tsx untuk merakit KerangkaHalaman, PanelInfo sapaan, dan komponen KatalogBuah modul Pesanan Online."
import React from 'react';
import type { Metadata } from 'next';
import { getSesi } from '@/lib/auth';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { PanelInfo } from '@/components/ui/InfoPanel';
import { KatalogBuah } from '@/modules/pesanan/components/KatalogBuah';

export const metadata: Metadata = {
  title: 'Katalog Buah — MyKiosBuah',
  description: 'Katalog belanja buah segar MyKiosBuah untuk pembeli',
};

export const dynamic = 'force-dynamic';

// [AI] prompt: "Render halaman katalog buah Pembeli dengan data buah aktif dari server."
export default async function HalamanKatalogPembeli() {
  const sesi = await getSesi();

  return (
    <KerangkaHalaman
      title="Katalog Pembeli"
      peran="pembeli"
      namaPengguna={sesi?.nama || 'Pelanggan'}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'PESAN', baris2: 'Online' }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <PanelInfo
          variant="cream"
          title={`Halo, ${sesi?.nama || 'Pelanggan Setia'}!`}
          description="Pilih buah segar favorit Anda, tambahkan ke keranjang, lalu lakukan checkout."
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          }
        />

        <KatalogBuah />
      </div>
    </KerangkaHalaman>
  );
}
