// [AI] prompt: "Buat DaftarPesananPembeli.tsx Client Component untuk menampilkan daftar pesanan pembeli, filter status, detail pesanan via LembarBawah, dan pembatalan pesanan yang masih Sedang Disiapkan."
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { KartuQris } from '@/components/ui/KartuQris';
import { Pill, type PillVariant } from '@/components/ui/Pill';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import type { Pesanan, StatusPesanan } from '@/modules/pesanan/types';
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
  const [membatalkan, setMembatalkan] = useState(false);
  const [galatBatal, setGalatBatal] = useState<string | null>(null);

  useEffect(() => {
    void muatPesanan();
  }, []);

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
                  <Button
                    title="Lihat Detail"
                    variant="sekunder"
                    onClick={() => {
                      setGalatBatal(null);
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
        onClose={() => setTerpilih(null)}
        title={terpilih ? `Detail Pesanan #${terpilih.idPesanan}` : 'Detail Pesanan'}
      >
        {terpilih && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <Pill variant={warnaStatus(terpilih.statusPesanan)}>
                {terpilih.statusPesanan}
              </Pill>
              <span className={styles.tanggal}>
                {formatTanggalWaktu(terpilih.tanggalPesanan)}
              </span>
            </div>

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
                onClick={() => setTerpilih(null)}
              />
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
