// [AI] prompt: "Buat halaman src/app/(pembeli)/checkout/page.tsx untuk merakit KerangkaHalaman dan HalamanCheckout modul Pesanan Online."
import React from 'react';
import type { Metadata } from 'next';
import { getSesi } from '@/lib/auth';
import { ambilProfilPengguna } from '@/modules/akun/service';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { HalamanCheckout } from '@/modules/pesanan/components/HalamanCheckout';

export const metadata: Metadata = {
  title: 'Checkout Pesanan — MyKiosBuah',
  description: 'Review keranjang dan buat pesanan buah online MyKiosBuah',
};

export const instant = false;

// [AI] prompt: "Render halaman checkout Pembeli dengan KerangkaHalaman dan komponen HalamanCheckout."
export default async function HalamanCheckoutPembeli() {
  const sesi = await getSesi();
  const profil = sesi ? await ambilProfilPengguna(sesi.idPengguna).catch(() => null) : null;

  return (
    <KerangkaHalaman
      title="Checkout"
      peran="pembeli"
      namaPengguna={sesi?.nama || 'Pelanggan'}
      chipKiri={{ baris1: 'KIOS', baris2: 'Pasuruan' }}
      chipKanan={{ baris1: 'PESAN', baris2: 'Online' }}
    >
      <HalamanCheckout
        alamatAwal={profil?.alamat || ''}
        latAwal={profil?.latitude ?? null}
        lngAwal={profil?.longitude ?? null}
      />
    </KerangkaHalaman>
  );
}
