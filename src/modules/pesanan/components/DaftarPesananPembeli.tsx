// [AI] prompt: "Buat DaftarPesananPembeli.tsx Client Component untuk menampilkan daftar pesanan pembeli, filter status, detail pesanan via LembarBawah, dan pembatalan pesanan yang masih Sedang Disiapkan."
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { KartuQris } from '@/components/ui/KartuQris';
import { PetaLokasi } from '@/components/ui/PetaLokasi';
import { Pill, type PillVariant } from '@/components/ui/Pill';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import type { InfoLokasiPesanan, Pesanan, StatusPesanan } from '@/modules/pesanan/types';
import styles from './DaftarPesananPembeli.module.css';

function warnaStatus(status: StatusPesanan): PillVariant {
  if (status === 'Selesai') return 'hijau';
  if (status === 'Sedang Diantar') return 'kuning';
  return 'netral';
}

// [AI] prompt: "Komponen DaftarPesananPembeli mengambil GET /api/pesanan dan mendukung DELETE /api/pesanan/[id] untuk pembatalan."
export function DaftarPesananPembeli() {
  const [daftar, setDaftar] = useState<Pesanan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [tabStatus, setTabStatus] = useState('Semua');
  const [terpilih, setTerpilih] = useState<Pesanan | null>(null);
  const [lokasiLive, setLokasiLive] = useState<InfoLokasiPesanan | null>(null);
  const [membatalkan, setMembatalkan] = useState(false);
  const [galatBatal, setGalatBatal] = useState<string | null>(null);

  useEffect(() => {
    void muatPesanan();
  }, []);

  // [AI] prompt: "Polling GET /api/pesanan/[id]/lokasi setiap 4 detik saat pembeli membuka detail pesanan Diantar."
  const idTerpilih = terpilih?.idPesanan ?? null;
  const metodeTerpilih = terpilih?.metodePengiriman ?? null;
  const statusTerpilih = terpilih?.statusPesanan ?? null;

  useEffect(() => {
    if (!idTerpilih || metodeTerpilih !== 'Diantar') {
      return;
    }

    let aktif = true;

    async function ambilLokasi() {
      try {
        const res = await fetch(`/api/pesanan/${idTerpilih}/lokasi`);
        if (!res.ok) return;
        const json = await res.json().catch(() => null);
        const data: InfoLokasiPesanan | undefined = json?.data;
        if (!aktif || !data) return;
        setLokasiLive(data);
        setTerpilih((prev) =>
          prev && prev.idPesanan === data.idPesanan
            ? {
                ...prev,
                statusPesanan: data.statusPesanan,
                tujuanLat: data.tujuanLat,
                tujuanLng: data.tujuanLng,
                kurirLat: data.kurirLat,
                kurirLng: data.kurirLng,
                lokasiDiperbaruiPada: data.lokasiDiperbaruiPada,
              }
            : prev
        );
      } catch {
        // Abaikan error jaringan sementara saat polling live tracking
      }
    }

    void ambilLokasi();

    if (statusTerpilih !== 'Sedang Diantar') {
      return () => {
        aktif = false;
      };
    }

    const timer = setInterval(() => {
      void ambilLokasi();
    }, 4000);

    return () => {
      aktif = false;
      clearInterval(timer);
    };
  }, [idTerpilih, metodeTerpilih, statusTerpilih]);

  async function muatPesanan() {
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch('/api/pesanan');
      const json = await res.json();
      if (!res.ok) {
        setGalat(json?.error?.pesan ?? 'Gagal memuat daftar pesanan');
        return;
      }
      setDaftar(Array.isArray(json.data) ? json.data : []);
    } catch {
      setGalat('Tidak dapat terhubung ke server');
    } finally {
      setMemuat(false);
    }
  }

  const tabs = useMemo(
    () => [
      { id: 'Semua', label: 'Semua', count: daftar.length },
      {
        id: 'Sedang Disiapkan',
        label: 'Disiapkan',
        count: daftar.filter((p) => p.statusPesanan === 'Sedang Disiapkan').length,
      },
      {
        id: 'Sedang Diantar',
        label: 'Diantar',
        count: daftar.filter((p) => p.statusPesanan === 'Sedang Diantar').length,
      },
      {
        id: 'Selesai',
        label: 'Selesai',
        count: daftar.filter((p) => p.statusPesanan === 'Selesai').length,
      },
    ],
    [daftar]
  );

  const tersaring = useMemo(() => {
    if (tabStatus === 'Semua') return daftar;
    return daftar.filter((p) => p.statusPesanan === tabStatus);
  }, [daftar, tabStatus]);

  async function konfirmasiBatalkan(idPesanan: number) {
    setMembatalkan(true);
    setGalatBatal(null);
    try {
      const res = await fetch(`/api/pesanan/${idPesanan}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) {
        setGalatBatal(json?.error?.pesan ?? 'Gagal membatalkan pesanan');
        return;
      }
      setTerpilih(null);
      await muatPesanan();
    } catch {
      setGalatBatal('Tidak dapat terhubung ke server');
    } finally {
      setMembatalkan(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <SectionHeader
        title="Pesanan Saya"
        subtitle={`${daftar.length} pesanan tercatat`}
      />

      <TabFilter tabs={tabs} activeTab={tabStatus} onChange={setTabStatus} />

      {memuat && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.kosong}>Memuat pesanan...</div>
        </KartuPanel>
      )}

      {!memuat && galat && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.kosong}>
            <p>{galat}</p>
            <Button title="Coba Lagi" variant="sekunder" onClick={() => void muatPesanan()} />
          </div>
        </KartuPanel>
      )}

      {!memuat && !galat && tersaring.length === 0 && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.kosong}>Belum ada pesanan pada status ini.</div>
        </KartuPanel>
      )}

      {!memuat &&
        !galat &&
        tersaring.map((p) => {
          const ringkas = p.item
            .map((i) => `${i.namaBuah} (${i.beratKg.toLocaleString('id-ID')} ${i.simbolSatuan})`)
            .join(', ');

          return (
            <KartuPanel key={p.idPesanan} variant="putih" padding="md">
              <div className={styles.headerKartu}>
                <div>
                  <div className={styles.kodePesanan}>Pesanan #{p.idPesanan}</div>
                  <div className={styles.tanggal}>{formatTanggalWaktu(p.tanggalPesanan)}</div>
                </div>
                <Pill variant={warnaStatus(p.statusPesanan)}>{p.statusPesanan}</Pill>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Pill variant="netral">{p.metodePengiriman}</Pill>
                <Pill variant="netral">{p.metodeBayar}</Pill>
              </div>

              <p className={styles.ringkasanItem}>{ringkas}</p>

              <div className={styles.footerKartu}>
                <span className={styles.totalTeks}>{formatRupiah(p.totalPesanan)}</span>
                <div className={styles.aksiGroup}>
                  {p.metodePengiriman === 'Diantar' && p.statusPesanan === 'Sedang Diantar' && (
                    <Button
                      title="Lacak Live"
                      variant="utama"
                      onClick={() => {
                        setGalatBatal(null);
                        setLokasiLive(null);
                        setTerpilih(p);
                      }}
                    />
                  )}
                  <Button
                    title="Lihat Detail"
                    variant="sekunder"
                    onClick={() => {
                      setGalatBatal(null);
                      setLokasiLive(null);
                      setTerpilih(p);
                    }}
                  />
                </div>
              </div>
            </KartuPanel>
          );
        })}

      <BottomSheet
        isOpen={terpilih !== null}
        onClose={() => {
          setTerpilih(null);
          setLokasiLive(null);
        }}
        title={terpilih ? `Detail Pesanan #${terpilih.idPesanan}` : 'Detail Pesanan'}
      >
        {terpilih && (() => {
          const tampilkanPetaLive =
            terpilih.metodePengiriman === 'Diantar' &&
            (terpilih.statusPesanan === 'Sedang Diantar' ||
              (lokasiLive?.tujuanLat ?? terpilih.tujuanLat) !== null);

          const blokPetaLive = tampilkanPetaLive ? (
            <div style={{ marginTop: 10, marginBottom: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <strong style={{ fontSize: 13 }}>Pelacakan Pengiriman Live</strong>
                <Pill
                  variant={
                    terpilih.statusPesanan === 'Sedang Diantar'
                      ? 'hijau'
                      : terpilih.statusPesanan === 'Selesai'
                        ? 'netral'
                        : 'kuning'
                  }
                >
                  {terpilih.statusPesanan === 'Sedang Diantar'
                    ? 'Live (4 dtk)'
                    : terpilih.statusPesanan === 'Selesai'
                      ? 'Sudah Tiba'
                      : 'Menunggu Kurir'}
                </Pill>
              </div>
              <PetaLokasi
                mode="rute-live"
                lat={lokasiLive?.tujuanLat ?? terpilih.tujuanLat}
                lng={lokasiLive?.tujuanLng ?? terpilih.tujuanLng}
                kurirLat={lokasiLive?.kurirLat ?? terpilih.kurirLat}
                kurirLng={lokasiLive?.kurirLng ?? terpilih.kurirLng}
                lokasiDiperbaruiPada={
                  lokasiLive?.lokasiDiperbaruiPada ?? terpilih.lokasiDiperbaruiPada
                }
                alamatTujuan={lokasiLive?.alamatKirim ?? terpilih.alamatKirim}
              />
            </div>
          ) : null;

          const tahapAktif =
            terpilih.statusPesanan === 'Selesai'
              ? 3
              : terpilih.statusPesanan === 'Sedang Diantar'
                ? 2
                : 1;

          return (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <Pill variant={warnaStatus(terpilih.statusPesanan)}>
                  {terpilih.statusPesanan}
                </Pill>
                <span className={styles.tanggal}>
                  {formatTanggalWaktu(terpilih.tanggalPesanan)}
                </span>
              </div>

              {terpilih.metodePengiriman === 'Diantar' && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 6,
                    marginBottom: 10,
                    fontSize: 11.5,
                    textAlign: 'center',
                  }}
                >
                  {['1. Disiapkan', '2. Diantar', '3. Tiba'].map((labelTahap, idx) => {
                    const aktif = idx + 1 <= tahapAktif;
                    return (
                      <div
                        key={labelTahap}
                        style={{
                          padding: '6px 4px',
                          borderRadius: 8,
                          fontWeight: 700,
                          background: aktif ? '#ecfdf5' : '#f4f7f4',
                          color: aktif ? '#065f46' : '#737b73',
                          border: aktif ? '1px solid #a7f3d0' : '1px solid #e2e6e2',
                        }}
                      >
                        {labelTahap}
                      </div>
                    );
                  })}
                </div>
              )}

              {terpilih.statusPesanan === 'Sedang Diantar' && blokPetaLive}

              {terpilih.item.map((item) => (
                <div key={item.idDetailPesanan} className={styles.detailBaris}>
                  <span>
                    {item.namaBuah} ({item.beratKg.toLocaleString('id-ID')} {item.simbolSatuan} &times;{' '}
                    {formatRupiah(item.hargaSatuan)})
                  </span>
                  <strong>{formatRupiah(item.subtotal)}</strong>
                </div>
              ))}

              <div className={styles.detailBaris}>
                <span>Biaya Antar ({terpilih.metodePengiriman})</span>
                <span>{formatRupiah(terpilih.biayaAntar)}</span>
              </div>
              <div className={styles.detailBaris} style={{ borderBottom: 'none', fontWeight: 700 }}>
                <span>Total Pesanan ({terpilih.metodeBayar})</span>
                <span>{formatRupiah(terpilih.totalPesanan)}</span>
              </div>

              {terpilih.alamatKirim && (
                <p className={styles.ringkasanItem}>
                  <strong>Alamat:</strong> {terpilih.alamatKirim}
                </p>
              )}

              {terpilih.statusPesanan !== 'Sedang Diantar' && blokPetaLive}

              {terpilih.metodeBayar === 'QRIS' && terpilih.statusPesanan !== 'Selesai' && (
                <KartuQris
                  nominal={terpilih.totalPesanan}
                  catatan="Jika belum melakukan pembayaran, silakan pindai QRIS Mansur Buah di atas sesuai nominal pesanan."
                />
              )}

              {galatBatal && <div className={styles.errorBox}>{galatBatal}</div>}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                {terpilih.statusPesanan === 'Sedang Disiapkan' && (
                  <Button
                    title={membatalkan ? 'Membatalkan...' : 'Batalkan Pesanan'}
                    variant="bahaya"
                    fullWidth
                    loading={membatalkan}
                    onClick={() => void konfirmasiBatalkan(terpilih.idPesanan)}
                  />
                )}
                <Button
                  title="Tutup"
                  variant="sekunder"
                  fullWidth
                  onClick={() => {
                    setTerpilih(null);
                    setLokasiLive(null);
                  }}
                />
              </div>
            </div>
          );
        })()}
      </BottomSheet>
    </div>
  );
}
