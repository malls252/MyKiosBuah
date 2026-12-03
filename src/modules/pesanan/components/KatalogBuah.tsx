// [AI] prompt: "Buat KatalogBuah.tsx Client Component untuk menampilkan daftar buah aktif dari database, pencarian, filter kategori, dan pengelolaan keranjang belanja pembeli."
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { formatRupiah } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Pill } from '@/components/ui/Pill';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import {
  bacaKeranjang,
  simpanKeranjang,
  type ItemKeranjang,
} from '@/modules/pesanan/lib/keranjang';
import styles from './KatalogBuah.module.css';

interface BuahKatalog {
  idBuah: number;
  namaBuah: string;
  namaKategori: string;
  hargaPerKg: number;
  simbolSatuan: string;
}

// [AI] prompt: "Komponen KatalogBuah memuat GET /api/buah?aktif=true dan menyinkronkan keranjang ke localStorage."
export function KatalogBuah() {
  const [daftarBuah, setDaftarBuah] = useState<BuahKatalog[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [kataCari, setKataCari] = useState('');
  const [kategoriAktif, setKategoriAktif] = useState('Semua');
  const [keranjang, setKeranjang] = useState<ItemKeranjang[]>([]);

  useEffect(() => {
    const id = setTimeout(() => {
      setKeranjang(bacaKeranjang());
    }, 0);
    void muatBuah();
    return () => clearTimeout(id);
  }, []);

  async function muatBuah() {
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch('/api/buah?aktif=true');
      const json = await res.json();
      if (!res.ok) {
        setGalat(json?.error?.pesan ?? 'Gagal memuat daftar buah');
        return;
      }
      setDaftarBuah(Array.isArray(json.data) ? json.data : []);
    } catch {
      setGalat('Tidak dapat terhubung ke server');
    } finally {
      setMemuat(false);
    }
  }

  const daftarTab = useMemo(() => {
    const hitungKategori = new Map<string, number>();
    for (const b of daftarBuah) {
      hitungKategori.set(b.namaKategori, (hitungKategori.get(b.namaKategori) ?? 0) + 1);
    }
    return [
      { id: 'Semua', label: 'Semua', count: daftarBuah.length },
      ...Array.from(hitungKategori.entries()).map(([kat, jumlah]) => ({
        id: kat,
        label: kat,
        count: jumlah,
      })),
    ];
  }, [daftarBuah]);

  const buahTersaring = useMemo(() => {
    const q = kataCari.trim().toLowerCase();
    return daftarBuah.filter((b) => {
      const cocokKat = kategoriAktif === 'Semua' || b.namaKategori === kategoriAktif;
      const cocokCari =
        q.length === 0 ||
        b.namaBuah.toLowerCase().includes(q) ||
        b.namaKategori.toLowerCase().includes(q);
      return cocokKat && cocokCari;
    });
  }, [daftarBuah, kategoriAktif, kataCari]);

  function ubahBeratKeranjang(buah: BuahKatalog, delta: number) {
    const ada = keranjang.find((item) => item.idBuah === buah.idBuah);
    let baru: ItemKeranjang[];
    if (!ada) {
      if (delta <= 0) return;
      baru = [
        ...keranjang,
        {
          idBuah: buah.idBuah,
          namaBuah: buah.namaBuah,
          namaKategori: buah.namaKategori,
          hargaPerKg: buah.hargaPerKg,
          simbolSatuan: buah.simbolSatuan,
          beratKg: 1,
        },
      ];
    } else {
      const beratBaru = Math.round((ada.beratKg + delta) * 1000) / 1000;
      if (beratBaru <= 0) {
        baru = keranjang.filter((item) => item.idBuah !== buah.idBuah);
      } else {
        baru = keranjang.map((item) =>
          item.idBuah === buah.idBuah ? { ...item, beratKg: Math.min(beratBaru, 999) } : item
        );
      }
    }
    setKeranjang(baru);
    simpanKeranjang(baru);
  }

  const totalEstimasi = useMemo(
    () => keranjang.reduce((acc, item) => acc + item.beratKg * item.hargaPerKg, 0),
    [keranjang]
  );

  return (
    <div className={styles.wrapper}>
      <SectionHeader
        title="Katalog Buah Segar"
        subtitle={`${buahTersaring.length} buah tersedia`}
      />

      <div className={styles.searchBox}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Cari nama buah atau kategori..."
          value={kataCari}
          onChange={(e) => setKataCari(e.target.value)}
        />
      </div>

      {daftarTab.length > 1 && (
        <TabFilter
          tabs={daftarTab}
          activeTab={kategoriAktif}
          onChange={setKategoriAktif}
        />
      )}

      {memuat && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.pesanKosong}>Memuat katalog buah...</div>
        </KartuPanel>
      )}

      {!memuat && galat && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.pesanKosong}>
            <p>{galat}</p>
            <Button title="Coba Lagi" variant="sekunder" onClick={() => void muatBuah()} />
          </div>
        </KartuPanel>
      )}

      {!memuat && !galat && buahTersaring.length === 0 && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.pesanKosong}>Buah tidak ditemukan untuk filter ini.</div>
        </KartuPanel>
      )}

      {!memuat && !galat && buahTersaring.length > 0 && (
        <div className={styles.gridBuah}>
          {buahTersaring.map((buah) => {
            const diKeranjang = keranjang.find((item) => item.idBuah === buah.idBuah);
            return (
              <KartuPanel key={buah.idBuah} variant="putih" padding="md">
                <div className={styles.buahRow}>
                  <div className={styles.buahInfo}>
                    <div className={styles.ikonBuah} aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="13" r="7" />
                        <path d="M12 6c0-2 1.5-3 3-3" />
                      </svg>
                    </div>
                    <div className={styles.detailTeks}>
                      <h3 className={styles.namaBuah}>{buah.namaBuah}</h3>
                      <div>
                        <Pill variant="netral">{buah.namaKategori}</Pill>
                      </div>
                      <span className={styles.hargaBuah}>
                        {formatRupiah(buah.hargaPerKg)} / {buah.simbolSatuan}
                      </span>
                    </div>
                  </div>

                  <div className={styles.kontrolTambah}>
                    {diKeranjang ? (
                      <div className={styles.stepper}>
                        <button
                          type="button"
                          className={styles.btnStep}
                          aria-label={`Kurangi ${buah.namaBuah}`}
                          onClick={() => ubahBeratKeranjang(buah, -0.5)}
                        >
                          −
                        </button>
                        <span className={styles.nilaiBerat}>
                          {diKeranjang.beratKg.toLocaleString('id-ID')} {buah.simbolSatuan}
                        </span>
                        <button
                          type="button"
                          className={styles.btnStep}
                          aria-label={`Tambah ${buah.namaBuah}`}
                          onClick={() => ubahBeratKeranjang(buah, 0.5)}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <Button
                        title="+ Keranjang"
                        variant="utama"
                        onClick={() => ubahBeratKeranjang(buah, 1)}
                      />
                    )}
                  </div>
                </div>
              </KartuPanel>
            );
          })}
        </div>
      )}

      {keranjang.length > 0 && (
        <div className={styles.barKeranjang}>
          <div className={styles.barInfo}>
            <span className={styles.barJudul}>{keranjang.length} jenis buah di keranjang</span>
            <span className={styles.barSub}>Estimasi {formatRupiah(totalEstimasi)}</span>
          </div>
          <Link href="/checkout" className={styles.btnCheckout}>
            Lanjut Checkout
          </Link>
        </div>
      )}
    </div>
  );
}
