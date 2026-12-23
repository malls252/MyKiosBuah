// [AI] prompt: Halaman sementara /admin supaya login tidak 404; merakit PanelInfo sesi dan SeksiKelolaAkunKasir. Konten ringkasan penjualan dan pesanan online akan digantikan pada Tugas 8.
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getSesi } from '@/lib/auth';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { PanelInfo } from '@/components/ui/InfoPanel';
import { KartuPanel } from '@/components/ui/CardPanel';
import { JudulSeksi } from '@/components/ui/SectionHeader';
import { SeksiKelolaAkunKasir } from '@/modules/akun/components/SeksiKelolaAkunKasir';

export const metadata: Metadata = {
  title: 'Beranda Super Admin — MyKiosBuah',
  description: 'Beranda utama Super Admin pemilik kios buah',
};

export const instant = false;

// [AI] prompt: Render halaman beranda Super Admin dengan sapaan sesi dan integrasi SeksiKelolaAkunKasir
export default async function HalamanBerandaAdmin() {
  const sesi = await getSesi();

  return (
    <KerangkaHalaman
      title="Super Admin"
      peran="admin"
      namaPengguna={sesi?.nama || 'Super Admin'}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'STATUS', baris2: 'Buka' }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <PanelInfo
          variant="hijau"
          title={`Selamat Datang, ${sesi?.nama || 'Pemilik Kios'}!`}
          description={`Anda masuk sebagai ${sesi?.peran || 'Super Admin'}. Pantau dan kelola seluruh aktivitas kios buah Anda di sini.`}
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          }
        />

        {/* Menu Cepat Pengelolaan Kios */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <JudulSeksi title="Menu Pengelolaan" subtitle="Akses cepat seluruh modul kios" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
            {[
              { href: '/admin/laporan', label: 'Laporan Penjualan', desc: 'Rekap harian & bulanan' },
              { href: '/admin/stok-masuk', label: 'Stok Masuk', desc: 'Catat penerimaan buah' },
              { href: '/admin/stok', label: 'Monitoring Stok', desc: 'Sisa stok & batch FIFO' },
              { href: '/admin/buah', label: 'Data Buah', desc: 'Kelola daftar & harga' },
              { href: '/admin/kategori-satuan', label: 'Kategori & Satuan', desc: 'Atur pengelompokan' },
              { href: '/admin/akun', label: 'Akun Kasir', desc: 'Kelola akses petugas' },
            ].map((item) => (
              <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
                <KartuPanel variant="putih" padding="sm">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--color-text-primary, #263b2d)' }}>
                      {item.label}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-secondary, #737b73)' }}>
                      {item.desc}
                    </span>
                  </div>
                </KartuPanel>
              </Link>
            ))}
          </div>
        </div>

        {/* Seksi Kelola Akun Kasir */}
        <SeksiKelolaAkunKasir />
      </div>
    </KerangkaHalaman>
  );
}
