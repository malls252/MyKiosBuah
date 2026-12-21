// [AI] prompt: "Buat HalamanCheckout.tsx Client Component untuk mengelola keranjang belanja, memilih metode pengiriman & pembayaran, serta mengirim pesanan ke POST /api/pesanan."
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatRupiah } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { KartuQris } from '@/components/ui/KartuQris';
import { PetaLokasi } from '@/components/ui/PetaLokasi';
import { SectionHeader } from '@/components/ui/SectionHeader';
import {
  bacaKeranjang,
  kosongkanKeranjang,
  simpanKeranjang,
  type ItemKeranjang,
} from '@/modules/pesanan/lib/keranjang';
import {
  BATAS_GRATIS_ONGKIR,
  TARIF_ANTAR_STANDAR,
} from '@/modules/pesanan/hitung';
import type { MetodeBayar, MetodePengiriman } from '@/modules/pesanan/types';
import styles from './HalamanCheckout.module.css';

// [AI] prompt: "Komponen HalamanCheckout membaca keranjang localStorage, menghitung estimasi, memilih titik lokasi peta GPS, dan mengirim pesanan baru ke server."
export function HalamanCheckout({
  alamatAwal = '',
  latAwal = null,
  lngAwal = null,
}: {
  alamatAwal?: string;
  latAwal?: number | null;
  lngAwal?: number | null;
}) {
  const router = useRouter();
  const [keranjang, setKeranjang] = useState<ItemKeranjang[]>([]);
  const [siap, setSiap] = useState(false);
  const [metodePengiriman, setMetodePengiriman] = useState<MetodePengiriman>('Diantar');
  const [alamatKirim, setAlamatKirim] = useState(alamatAwal);
  const [tujuanLat, setTujuanLat] = useState<number | null>(latAwal);
  const [tujuanLng, setTujuanLng] = useState<number | null>(lngAwal);
  const [saranAlamatPeta, setSaranAlamatPeta] = useState<string | null>(null);
  const [metodeBayar, setMetodeBayar] = useState<MetodeBayar>('Tunai');
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setKeranjang(bacaKeranjang());
      setSiap(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  function ubahJumlahItem(idBuah: number, arah: 1 | -1) {
    const baru = keranjang
      .map((item) => {
        if (item.idBuah !== idBuah) return item;
        if (item.modeBeli === 'biji' && item.beratPerBijiKg) {
          const bijiBaru = (item.jumlahBiji ?? 1) + arah;
          return {
            ...item,
            jumlahBiji: bijiBaru,
            beratKg: Math.round(bijiBaru * item.beratPerBijiKg * 1000) / 1000,
          };
        }
        return {
          ...item,
          beratKg: Math.round((item.beratKg + arah * 0.5) * 1000) / 1000,
        };
      })
      .filter((item) => item.beratKg > 0 && (item.modeBeli !== 'biji' || (item.jumlahBiji ?? 0) > 0));
    setKeranjang(baru);
    simpanKeranjang(baru);
  }

  function hapusItem(idBuah: number) {
    const baru = keranjang.filter((item) => item.idBuah !== idBuah);
    setKeranjang(baru);
    simpanKeranjang(baru);
  }

  const subtotalProduk = useMemo(
    () => keranjang.reduce((acc, i) => acc + i.beratKg * i.hargaPerKg, 0),
    [keranjang]
  );

  const biayaAntar = useMemo(() => {
    if (metodePengiriman === 'Ambil di Kios') return 0;
    return subtotalProduk >= BATAS_GRATIS_ONGKIR ? 0 : TARIF_ANTAR_STANDAR;
  }, [metodePengiriman, subtotalProduk]);

  const totalPesanan = subtotalProduk + biayaAntar;

  async function kirimPesanan(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);

    if (keranjang.length === 0) {
      setGalat('Keranjang masih kosong');
      return;
    }

    setMengirim(true);
    try {
      const res = await fetch('/api/pesanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item: keranjang.map((i) => ({ idBuah: i.idBuah, beratKg: i.beratKg })),
          metodePengiriman,
          alamatKirim: metodePengiriman === 'Diantar' ? alamatKirim.trim() : undefined,
          tujuanLat: metodePengiriman === 'Diantar' ? tujuanLat : null,
          tujuanLng: metodePengiriman === 'Diantar' ? tujuanLng : null,
          metodeBayar,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setGalat(json?.error?.pesan ?? 'Gagal membuat pesanan');
        return;
      }

      kosongkanKeranjang();
      router.push('/pesanan');
      router.refresh();
    } catch {
      setGalat('Tidak dapat terhubung ke server');
    } finally {
      setMengirim(false);
    }
  }

  if (!siap) {
    return (
      <KartuPanel variant="abu" padding="md">
        <div className={styles.kosongBox}>Memuat keranjang...</div>
      </KartuPanel>
    );
  }

  if (keranjang.length === 0) {
    return (
      <div className={styles.wrapper}>
        <SectionHeader title="Keranjang Belanja" subtitle="0 item" />
        <KartuPanel variant="abu" padding="lg">
          <div className={styles.kosongBox}>
            <span>Keranjang belanja Anda masih kosong.</span>
            <Button
              title="Pilih Buah di Katalog"
              variant="utama"
              onClick={() => router.push('/katalog')}
            />
          </div>
        </KartuPanel>
      </div>
    );
  }

  return (
    <form className={styles.wrapper} onSubmit={kirimPesanan}>
      <SectionHeader
        title="Keranjang & Checkout"
        subtitle={`${keranjang.length} jenis buah`}
      />

      {keranjang.map((item) => (
        <KartuPanel key={item.idBuah} variant="putih" padding="md">
          <div className={styles.itemRow}>
            <div className={styles.itemInfo}>
              <span className={styles.namaBuah}>{item.namaBuah}</span>
              <span className={styles.hargaSatuan}>
                {item.modeBeli === 'biji' && item.beratPerBijiKg ? (
                  <>
                    {formatRupiah(Math.round(item.hargaPerKg * item.beratPerBijiKg))} / biji (≈{' '}
                    {item.beratKg.toLocaleString('id-ID')} {item.simbolSatuan}) • Subtotal{' '}
                    {formatRupiah(item.beratKg * item.hargaPerKg)}
                  </>
                ) : (
                  <>
                    {formatRupiah(item.hargaPerKg)} / {item.simbolSatuan} • Subtotal{' '}
                    {formatRupiah(item.beratKg * item.hargaPerKg)}
                  </>
                )}
              </span>
            </div>

            <div className={styles.kontrol}>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className={styles.btnStep}
                  onClick={() => ubahJumlahItem(item.idBuah, -1)}
                >
                  −
                </button>
                <span className={styles.nilaiBerat}>
                  {item.modeBeli === 'biji'
                    ? `${item.jumlahBiji ?? 1} biji`
                    : `${item.beratKg.toLocaleString('id-ID')} ${item.simbolSatuan}`}
                </span>
                <button
                  type="button"
                  className={styles.btnStep}
                  onClick={() => ubahJumlahItem(item.idBuah, 1)}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className={styles.btnHapus}
                onClick={() => hapusItem(item.idBuah)}
              >
                Hapus
              </button>
            </div>
          </div>
        </KartuPanel>
      ))}

      <KartuPanel variant="putih" padding="md">
        <span className={styles.labelForm}>Metode Pengiriman</span>
        <div className={styles.opsiGroup}>
          <button
            type="button"
            className={`${styles.opsiBtn} ${
              metodePengiriman === 'Diantar' ? styles.opsiAktif : ''
            }`}
            onClick={() => setMetodePengiriman('Diantar')}
          >
            Diantar Kurir
          </button>
          <button
            type="button"
            className={`${styles.opsiBtn} ${
              metodePengiriman === 'Ambil di Kios' ? styles.opsiAktif : ''
            }`}
            onClick={() => setMetodePengiriman('Ambil di Kios')}
          >
            Ambil di Kios
          </button>
        </div>

        {metodePengiriman === 'Diantar' && (
          <div style={{ marginTop: 12 }}>
            <label htmlFor="alamat-kirim" className={styles.labelForm}>
              Alamat Pengiriman Lengkap
            </label>
            <textarea
              id="alamat-kirim"
              className={styles.textarea}
              placeholder="Contoh: Jl. Sultan Agung No. 12, Kota Pasuruan"
              value={alamatKirim}
              onChange={(e) => setAlamatKirim(e.target.value)}
            />
            <div style={{ marginTop: 10 }}>
              <PetaLokasi
                mode="pilih"
                lat={tujuanLat}
                lng={tujuanLng}
                alamatTujuan={alamatKirim}
                onPilihLokasi={(latBaru, lngBaru, alamatTerdeteksi) => {
                  setTujuanLat(latBaru);
                  setTujuanLng(lngBaru);
                  if (alamatTerdeteksi) {
                    if (alamatKirim.trim().length < 10) {
                      setAlamatKirim(alamatTerdeteksi);
                      setSaranAlamatPeta(null);
                    } else if (alamatTerdeteksi !== alamatKirim.trim()) {
                      setSaranAlamatPeta(alamatTerdeteksi);
                    }
                  }
                }}
              />
              {saranAlamatPeta && (
                <button
                  type="button"
                  onClick={() => {
                    setAlamatKirim(saranAlamatPeta);
                    setSaranAlamatPeta(null);
                  }}
                  style={{
                    marginTop: 8,
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px dashed #2e6b3e',
                    background: '#f4f7f4',
                    color: '#1b4332',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  📍 Pakai alamat hasil pin: &ldquo;{saranAlamatPeta}&rdquo;
                </button>
              )}
            </div>
          </div>
        )}
      </KartuPanel>

      <KartuPanel variant="putih" padding="md">
        <span className={styles.labelForm}>Metode Pembayaran</span>
        <div className={styles.opsiGroup}>
          <button
            type="button"
            className={`${styles.opsiBtn} ${metodeBayar === 'Tunai' ? styles.opsiAktif : ''}`}
            onClick={() => setMetodeBayar('Tunai')}
          >
            Tunai (COD / di Kios)
          </button>
          <button
            type="button"
            className={`${styles.opsiBtn} ${metodeBayar === 'QRIS' ? styles.opsiAktif : ''}`}
            onClick={() => setMetodeBayar('QRIS')}
          >
            QRIS
          </button>
        </div>

        {metodeBayar === 'QRIS' && (
          <KartuQris
            nominal={totalPesanan}
            catatan="Pindai QRIS Mansur Buah di atas sesuai total pesanan, lalu tekan Buat Pesanan Sekarang."
          />
        )}
      </KartuPanel>

      <KartuPanel variant="abu" padding="md">
        <div className={styles.barisRingkasan}>
          <span>Subtotal Produk</span>
          <span>{formatRupiah(subtotalProduk)}</span>
        </div>
        <div className={styles.barisRingkasan}>
          <span>
            Biaya Antar{' '}
            {metodePengiriman === 'Diantar' && subtotalProduk >= BATAS_GRATIS_ONGKIR
              ? '(Gratis ≥ Rp100.000)'
              : ''}
          </span>
          <span>{formatRupiah(biayaAntar)}</span>
        </div>
        <hr className={styles.garis} />
        <div className={styles.barisTotal}>
          <span>Total Pesanan</span>
          <span>{formatRupiah(totalPesanan)}</span>
        </div>
      </KartuPanel>

      {galat && <div className={styles.errorBox}>{galat}</div>}

      <Button
        type="submit"
        variant="utama"
        fullWidth
        loading={mengirim}
        title={mengirim ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
        subtitle={`${keranjang.length} item • ${formatRupiah(totalPesanan)}`}
      />
    </form>
  );
}
