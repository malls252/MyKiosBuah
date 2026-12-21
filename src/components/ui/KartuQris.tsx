// [AI] prompt: "Buat komponen reusable KartuQris.tsx untuk menampilkan gambar QRIS resmi Mansur Buah (/qris-mansur-buah.jpg) beserta nominal pembayaran pada halaman Kasir, Checkout, dan Detail Pesanan."
'use client';

import React from 'react';
import Image from 'next/image';
import { formatRupiah } from '@/lib/format';
import styles from './KartuQris.module.css';

interface KartuQrisProps {
  nominal?: number;
  catatan?: string;
}

export function KartuQris({
  nominal,
  catatan = 'Pindai QRIS Mansur Buah (NMID: ID1026538919741) melalui aplikasi e-wallet atau mobile banking Anda.',
}: KartuQrisProps) {
  return (
    <div className={styles.wadah}>
      <p className={styles.judul}>Scan QRIS — Mansur Buah</p>
      {typeof nominal === 'number' && nominal > 0 && (
        <div className={styles.nominal}>Total Bayar: {formatRupiah(nominal)}</div>
      )}
      <div className={styles.bingkaiGambar}>
        <Image
          src="/qris-mansur-buah.jpg"
          alt="Kode QRIS Mansur Buah NMID ID1026538919741"
          width={260}
          height={368}
          className={styles.gambarQris}
        />
      </div>
      <p className={styles.catatan}>{catatan}</p>
    </div>
  );
}
