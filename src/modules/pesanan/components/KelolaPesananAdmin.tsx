// [AI] prompt: "Buat KelolaPesananAdmin.tsx Client Component untuk menampilkan pesanan online masuk dan memperbarui status pesanan lewat PATCH /api/pesanan/[id]."
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Pill, type PillVariant } from '@/components/ui/Pill';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import type { Pesanan, StatusPesanan } from '@/modules/pesanan/types';
import styles from './KelolaPesananAdmin.module.css';

function warnaStatus(status: StatusPesanan): PillVariant {
  if (status === 'Selesai') return 'hijau';
  if (status === 'Sedang Diantar') return 'kuning';
  return 'netral';
}

// [AI] prompt: "Komponen KelolaPesananAdmin memuat GET /api/pesanan dan memproses perubahan status oleh Super Admin."
export function KelolaPesananAdmin() {
  const [daftar, setDaftar] = useState<Pesanan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatAksi, setGalatAksi] = useState<string | null>(null);
  const [tabStatus, setTabStatus] = useState('Semua');
  const [cari, setCari] = useState('');
  const [memprosesId, setMemprosesId] = useState<number | null>(null);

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

  async function ubahStatus(idPesanan: number, statusBaru: StatusPesanan) {
    setMemprosesId(idPesanan);
    setGalatAksi(null);
    try {
      const res = await fetch(`/api/pesanan/${idPesanan}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statusPesanan: statusBaru }),
      });
      const json = await res.json();
      if (!res.ok) {
        setGalatAksi(json?.error?.pesan ?? 'Gagal memperbarui status pesanan');
        return;
      }
      await muatPesanan();
    } catch {
      setGalatAksi('Tidak dapat terhubung ke server');
    } finally {
      setMemprosesId(null);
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
    const q = cari.trim().toLowerCase();
    return daftar.filter((p) => {
      const cocokTab = tabStatus === 'Semua' || p.statusPesanan === tabStatus;
      const cocokCari =
        q.length === 0 ||
        p.namaPembeli.toLowerCase().includes(q) ||
        String(p.idPesanan).includes(q);
      return cocokTab && cocokCari;
    });
  }, [daftar, tabStatus, cari]);

  return (
    <div className={styles.wrapper}>
      <SectionHeader
        title="Pesanan Online Masuk"
        subtitle={`${daftar.length} total pesanan`}
      />

      <div className={styles.searchBox}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Cari nama pembeli atau nomor pesanan..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />
      </div>

      <TabFilter tabs={tabs} activeTab={tabStatus} onChange={setTabStatus} />

      {galatAksi && <div className={styles.errorBox}>{galatAksi}</div>}

      {memuat && (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.kosong}>Memuat pesanan masuk...</div>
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
          <div className={styles.kosong}>Belum ada pesanan pada filter ini.</div>
        </KartuPanel>
      )}

      {!memuat &&
        !galat &&
        tersaring.map((p) => {
          const ringkas = p.item
            .map((i) => `${i.namaBuah} (${i.beratKg.toLocaleString('id-ID')} ${i.simbolSatuan})`)
            .join(', ');
          const sedangProses = memprosesId === p.idPesanan;

          return (
            <KartuPanel key={p.idPesanan} variant="putih" padding="md">
              <div className={styles.headerKartu}>
                <div>
                  <div className={styles.namaPembeli}>
                    #{p.idPesanan} • {p.namaPembeli}
                  </div>
                  <div className={styles.metaTeks}>{formatTanggalWaktu(p.tanggalPesanan)}</div>
                </div>
                <Pill variant={warnaStatus(p.statusPesanan)}>{p.statusPesanan}</Pill>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Pill variant="netral">{p.metodePengiriman}</Pill>
                <Pill variant="netral">{p.metodeBayar}</Pill>
              </div>

              <p className={styles.ringkasan}>
                {ringkas}
                {p.alamatKirim ? ` • Alamat: ${p.alamatKirim}` : ''}
              </p>

              <div className={styles.footerKartu}>
                <span className={styles.totalTeks}>{formatRupiah(p.totalPesanan)}</span>
                <div className={styles.aksiGroup}>
                  {p.statusPesanan === 'Sedang Disiapkan' && p.metodePengiriman === 'Diantar' && (
                    <Button
                      title="Kirim Pesanan"
                      variant="sekunder"
                      loading={sedangProses}
                      onClick={() => void ubahStatus(p.idPesanan, 'Sedang Diantar')}
                    />
                  )}
                  {p.statusPesanan !== 'Selesai' && (
                    <Button
                      title="Tandai Selesai"
                      variant="utama"
                      loading={sedangProses}
                      onClick={() => void ubahStatus(p.idPesanan, 'Selesai')}
                    />
                  )}
                </div>
              </div>
            </KartuPanel>
          );
        })}
    </div>
  );
}
