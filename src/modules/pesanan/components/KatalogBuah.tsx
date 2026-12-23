// [AI] prompt: "Buat KatalogBuah.tsx Client Component untuk menampilkan daftar buah aktif dari database, pencarian, filter kategori, dan pengelolaan keranjang belanja pembeli."
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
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
  type ModeBeli,
} from '@/modules/pesanan/lib/keranjang';
import {
  dapatkanBeratPerBijiKg,
  dapatkanGambarBuah,
  dapatkanTagPromoBuah,
  formatEstimasiBeratBiji,
} from '@/modules/pesanan/lib/gambarBuah';
import styles from './KatalogBuah.module.css';

interface BuahKatalog {
  idBuah: number;
  namaBuah: string;
  namaKategori: string;
  hargaPerKg: number;
  simbolSatuan: string;
  totalTerjualKg?: number;
  bestSeller?: boolean;
}

// [AI] prompt: "Komponen KatalogBuah memuat GET /api/buah?aktif=true dan menyinkronkan keranjang ke localStorage."
export function KatalogBuah() {
  const [daftarBuah, setDaftarBuah] = useState<BuahKatalog[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [kataCari, setKataCari] = useState('');
  const [kategoriAktif, setKategoriAktif] = useState('Semua');
  const [keranjang, setKeranjang] = useState<ItemKeranjang[]>([]);
  const [modePilihan, setModePilihan] = useState<Record<number, ModeBeli>>({});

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
    let jumlahBestSeller = 0;
    for (const b of daftarBuah) {
      hitungKategori.set(b.namaKategori, (hitungKategori.get(b.namaKategori) ?? 0) + 1);
      if (b.bestSeller) {
        jumlahBestSeller += 1;
      }
    }
    return [
      { id: 'Semua', label: 'Semua', count: daftarBuah.length },
      { id: 'Best Seller', label: 'Best Seller', count: jumlahBestSeller },
      ...Array.from(hitungKategori.entries()).map(([kat, jumlah]) => ({
        id: kat,
        label: kat,
        count: jumlah,
      })),
    ];
  }, [daftarBuah]);

  const buahTersaring = useMemo(() => {
    const q = kataCari.trim().toLowerCase();
    const hasil = daftarBuah.filter((b) => {
      const cocokKat =
        kategoriAktif === 'Semua'
          ? true
          : kategoriAktif === 'Best Seller'
            ? Boolean(b.bestSeller)
            : b.namaKategori === kategoriAktif;
      const cocokCari =
        q.length === 0 ||
        b.namaBuah.toLowerCase().includes(q) ||
        b.namaKategori.toLowerCase().includes(q);
      return cocokKat && cocokCari;
    });

    if (kategoriAktif === 'Best Seller') {
      return [...hasil].sort(
        (a, b) => (b.totalTerjualKg ?? 0) - (a.totalTerjualKg ?? 0)
      );
    }
    return hasil;
  }, [daftarBuah, kategoriAktif, kataCari]);

  function ambilModeBuah(buahId: number, diKeranjang?: ItemKeranjang): ModeBeli {
    return modePilihan[buahId] ?? diKeranjang?.modeBeli ?? 'kg';
  }

  function ubahModeBuah(buah: BuahKatalog, modeBaru: ModeBeli) {
    setModePilihan((prev) => ({ ...prev, [buah.idBuah]: modeBaru }));
    const ada = keranjang.find((item) => item.idBuah === buah.idBuah);
    if (!ada) return;

    const beratPerBiji = dapatkanBeratPerBijiKg(buah.namaBuah);
    const baru = keranjang.map((item) => {
      if (item.idBuah !== buah.idBuah) return item;
      if (modeBaru === 'biji') {
        const jumlahBiji = Math.max(1, Math.round(item.beratKg / beratPerBiji));
        const beratKg = Math.round(jumlahBiji * beratPerBiji * 1000) / 1000;
        return {
          ...item,
          modeBeli: 'biji' as const,
          jumlahBiji,
          beratPerBijiKg: beratPerBiji,
          beratKg,
        };
      }
      const beratKg = Math.max(0.5, Math.round(item.beratKg * 2) / 2);
      return {
        ...item,
        modeBeli: 'kg' as const,
        jumlahBiji: undefined,
        beratPerBijiKg: undefined,
        beratKg,
      };
    });
    setKeranjang(baru);
    simpanKeranjang(baru);
  }

  function ubahJumlahKeranjang(buah: BuahKatalog, delta: number, mode: ModeBeli) {
    const ada = keranjang.find((item) => item.idBuah === buah.idBuah);
    const beratPerBiji = dapatkanBeratPerBijiKg(buah.namaBuah);
    let baru: ItemKeranjang[];

    if (!ada) {
      if (delta <= 0) return;
      if (mode === 'biji') {
        baru = [
          ...keranjang,
          {
            idBuah: buah.idBuah,
            namaBuah: buah.namaBuah,
            namaKategori: buah.namaKategori,
            hargaPerKg: buah.hargaPerKg,
            simbolSatuan: buah.simbolSatuan,
            beratKg: beratPerBiji,
            modeBeli: 'biji',
            jumlahBiji: 1,
            beratPerBijiKg: beratPerBiji,
          },
        ];
      } else {
        baru = [
          ...keranjang,
          {
            idBuah: buah.idBuah,
            namaBuah: buah.namaBuah,
            namaKategori: buah.namaKategori,
            hargaPerKg: buah.hargaPerKg,
            simbolSatuan: buah.simbolSatuan,
            beratKg: 1,
            modeBeli: 'kg',
          },
        ];
      }
    } else if (mode === 'biji') {
      const bijiSekarang = ada.jumlahBiji ?? Math.max(1, Math.round(ada.beratKg / beratPerBiji));
      const bijiBaru = bijiSekarang + delta;
      if (bijiBaru <= 0) {
        baru = keranjang.filter((item) => item.idBuah !== buah.idBuah);
      } else {
        const beratKg = Math.round(bijiBaru * beratPerBiji * 1000) / 1000;
        baru = keranjang.map((item) =>
          item.idBuah === buah.idBuah
            ? {
                ...item,
                modeBeli: 'biji',
                jumlahBiji: Math.min(bijiBaru, 999),
                beratPerBijiKg: beratPerBiji,
                beratKg: Math.min(beratKg, 999),
              }
            : item
        );
      }
    } else {
      const beratBaru = Math.round((ada.beratKg + delta) * 1000) / 1000;
      if (beratBaru <= 0) {
        baru = keranjang.filter((item) => item.idBuah !== buah.idBuah);
      } else {
        baru = keranjang.map((item) =>
          item.idBuah === buah.idBuah
            ? { ...item, modeBeli: 'kg', jumlahBiji: undefined, beratPerBijiKg: undefined, beratKg: Math.min(beratBaru, 999) }
            : item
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
      {/* [AI] prompt: "Tambahkan banner promosi dan diskon di bagian atas katalog pembeli agar tampilan lebih menarik." */}
      <div className={styles.promoBanner} role="region" aria-label="Promosi KiosBuah">
        <div className={styles.promoKonten}>
          <div className={styles.promoBadgeRow}>
            <span className={styles.promoBadge}>Promo Panen Segar</span>
            <span className={styles.promoChip}>Hemat s.d. 15%</span>
          </div>
          <h3 className={styles.promoJudul}>Buah Segar Langsung dari Kebun</h3>
          <p className={styles.promoDeskripsi}>
            Gratis ongkir area Pasuruan untuk minimal belanja Rp100.000 &amp; garansi buah segar pilihan setiap hari!
          </p>
        </div>
        <div className={styles.promoIlustrasi} aria-hidden="true">
          <Image src="/logo-mykiosbuah.png" alt="MyKiosBuah" width={60} height={60} />
        </div>
      </div>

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
            const tagPromoBawaan = dapatkanTagPromoBuah(buah.namaBuah);
            const tagPromo = buah.bestSeller
              ? 'Best Seller'
              : tagPromoBawaan === 'Panen Segar'
                ? 'Panen Segar'
                : null;
            const mode = ambilModeBuah(buah.idBuah, diKeranjang);
            const beratPerBiji = dapatkanBeratPerBijiKg(buah.namaBuah);
            const hargaPerBiji = Math.round(buah.hargaPerKg * beratPerBiji);
            const jumlahBiji =
              diKeranjang?.jumlahBiji ??
              (diKeranjang ? Math.max(1, Math.round(diKeranjang.beratKg / beratPerBiji)) : 0);

            return (
              <KartuPanel key={buah.idBuah} variant="putih" padding="md">
                <div className={styles.buahRow}>
                  <div className={styles.buahInfo}>
                    <Image
                      src={dapatkanGambarBuah(buah.namaBuah)}
                      alt={buah.namaBuah}
                      className={styles.gambarBuah}
                      width={64}
                      height={64}
                    />
                    <div className={styles.detailTeks}>
                      <h3 className={styles.namaBuah}>{buah.namaBuah}</h3>
                      <div className={styles.badgeBaris}>
                        <Pill variant="netral">{buah.namaKategori}</Pill>
                        {tagPromo && <span className={styles.badgePromo}>{tagPromo}</span>}
                      </div>
                      <span className={styles.hargaBuah}>
                        {mode === 'biji' ? (
                          <>
                            {formatRupiah(hargaPerBiji)} / biji{' '}
                            <span className={styles.estimasiBiji}>
                              ({formatEstimasiBeratBiji(beratPerBiji)})
                            </span>
                          </>
                        ) : (
                          <>
                            {formatRupiah(buah.hargaPerKg)} / {buah.simbolSatuan}
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className={styles.kontrolTambah}>
                    <div className={styles.modeToggle} role="group" aria-label={`Satuan beli ${buah.namaBuah}`}>
                      <button
                        type="button"
                        className={`${styles.modeBtn} ${mode === 'kg' ? styles.modeBtnAktif : ''}`}
                        onClick={() => ubahModeBuah(buah, 'kg')}
                      >
                        Per Kg
                      </button>
                      <button
                        type="button"
                        className={`${styles.modeBtn} ${mode === 'biji' ? styles.modeBtnAktif : ''}`}
                        onClick={() => ubahModeBuah(buah, 'biji')}
                      >
                        Per Biji
                      </button>
                    </div>

                    {diKeranjang ? (
                      <div className={styles.stepper}>
                        <button
                          type="button"
                          className={styles.btnStep}
                          aria-label={`Kurangi ${buah.namaBuah}`}
                          onClick={() => ubahJumlahKeranjang(buah, mode === 'biji' ? -1 : -0.5, mode)}
                        >
                          −
                        </button>
                        <span className={styles.nilaiBerat}>
                          {mode === 'biji'
                            ? `${jumlahBiji} biji`
                            : `${diKeranjang.beratKg.toLocaleString('id-ID')} ${buah.simbolSatuan}`}
                        </span>
                        <button
                          type="button"
                          className={styles.btnStep}
                          aria-label={`Tambah ${buah.namaBuah}`}
                          onClick={() => ubahJumlahKeranjang(buah, mode === 'biji' ? 1 : 0.5, mode)}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <Button
                        title="+ Keranjang"
                        variant="utama"
                        onClick={() => ubahJumlahKeranjang(buah, 1, mode)}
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
