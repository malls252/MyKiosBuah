// [AI] prompt: "Buat halaman /admin/stok untuk Super Admin memantau ringkasan sisa stok per buah (beserta status menipis) dan daftar antrean batch FIFO."
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Pill } from '@/components/ui/Pill';
import { JudulSeksi } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import type { BatchStok, RingkasanStokBuah } from '@/modules/stok/types';
import styles from '../stok-masuk/stok-masuk.module.css';

function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nominal);
}

function formatBerat(kg: number): string {
  return Number(kg).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

function formatTanggal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// [AI] prompt: "Komponen HalamanAdminStok menampilkan ringkasan sisa stok buah dan antrean batch FIFO."
export default function HalamanAdminStok() {
  const [ringkasan, setRingkasan] = useState<RingkasanStokBuah[]>([]);
  const [daftarBatch, setDaftarBatch] = useState<BatchStok[]>([]);
  const [sedangMemuat, setSedangMemuat] = useState(true);

  const [tabAktif, setTabAktif] = useState<'ringkasan' | 'batch'>('ringkasan');
  const [filterStatusBatch, setFilterStatusBatch] = useState<
    'semua' | 'Tersedia' | 'Habis'
  >('Tersedia');
  const [kataKunciCari, setKataKunciCari] = useState('');

  const muatData = useCallback(async (tampilkanLoading = true) => {
    if (tampilkanLoading) {
      setSedangMemuat(true);
    }
    try {
      const res = await fetch('/api/batch');
      const json = await res.json();

      setRingkasan(json.data?.ringkasan || []);
      setDaftarBatch(json.data?.daftarBatch || []);
    } catch {
      console.error('Gagal memuat data batch dan sisa stok');
    } finally {
      setSedangMemuat(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => muatData(false));
  }, [muatData]);

  const kataKunci = kataKunciCari.trim().toLowerCase();

  const ringkasanTersaring = ringkasan.filter((item) =>
    item.namaBuah.toLowerCase().includes(kataKunci)
  );

  const batchTersaring = daftarBatch.filter((batch) => {
    if (
      filterStatusBatch !== 'semua' &&
      batch.statusBatch !== filterStatusBatch
    ) {
      return false;
    }
    if (!kataKunci) return true;
    return (
      batch.namaBuah.toLowerCase().includes(kataKunci) ||
      `#${batch.idBatch}`.includes(kataKunci) ||
      (batch.catatanMasuk || '').toLowerCase().includes(kataKunci)
    );
  });

  const jumlahStokMenipis = ringkasan.filter((r) => r.stokMenipis).length;
  const totalBatchTersedia = daftarBatch.filter(
    (b) => b.statusBatch === 'Tersedia'
  ).length;

  return (
    <KerangkaHalaman
      title="Batch & Sisa Stok"
      peran="admin"
      chipKiri={{ baris1: 'STOK', baris2: 'FIFO' }}
      chipKanan={{
        baris1: 'MENIPIS',
        baris2: `${jumlahStokMenipis} Buah`,
      }}
    >
      <div className={styles.wadah}>
        <JudulSeksi title="Daftar Batch & Sisa Stok" />

        <div className={styles.barisSubmenu}>
          <Link
            href="/admin/stok-masuk"
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-primary, #2e6b3e)',
              textDecoration: 'none',
            }}
          >
            &larr; Catat Stok Masuk Baru
          </Link>
        </div>

        <div className={styles.barisStat}>
          <KartuPanel variant="abu" padding="sm">
            <div className={styles.kartuStat}>
              <span className={styles.labelStat}>Batch Aktif (Tersedia)</span>
              <span className={styles.nilaiStat}>
                {totalBatchTersedia} Batch
              </span>
            </div>
          </KartuPanel>
          <KartuPanel variant="abu" padding="sm">
            <div className={styles.kartuStat}>
              <span className={styles.labelStat}>Perlu Restok Segera</span>
              <span
                className={`${styles.nilaiStat} ${
                  jumlahStokMenipis > 0 ? styles.nilaiStatMerah : ''
                }`}
              >
                {jumlahStokMenipis} Buah
              </span>
            </div>
          </KartuPanel>
        </div>

        <div className={styles.barisCari}>
          <input
            type="text"
            className={styles.inputCari}
            placeholder="Cari nama buah, #batch, atau catatan..."
            value={kataKunciCari}
            onChange={(e) => setKataKunciCari(e.target.value)}
          />
          <span className={styles.ikonCari}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
        </div>

        <TabFilter
          tabs={[
            { id: 'ringkasan', label: 'Sisa Stok Buah' },
            { id: 'batch', label: 'Antrean Batch FIFO' },
          ]}
          activeTab={tabAktif}
          onChange={(id) => setTabAktif(id as 'ringkasan' | 'batch')}
        />

        {sedangMemuat ? (
          <KartuPanel padding="md">
            <div className={styles.keadaanKosong}>Memuat data stok...</div>
          </KartuPanel>
        ) : (
          <>
            {tabAktif === 'ringkasan' && (
              <div className={styles.daftarKartu}>
                {ringkasanTersaring.length === 0 ? (
                  <KartuPanel padding="md">
                    <div className={styles.keadaanKosong}>
                      Tidak ada data buah yang cocok.
                    </div>
                  </KartuPanel>
                ) : (
                  ringkasanTersaring.map((item) => (
                    <KartuPanel key={item.idBuah} padding="md">
                      <div className={styles.barisAtas}>
                        <div>
                          <div className={styles.judulKartu}>
                            {item.namaBuah}
                          </div>
                          <div className={styles.subjudulKartu}>
                            {item.namaKategori} · Min.{' '}
                            {formatBerat(item.stokMinimum)} {item.simbolSatuan}
                          </div>
                        </div>
                        <Pill
                          variant={
                            !item.aktif
                              ? 'netral'
                              : item.stokMenipis
                                ? 'merah'
                                : 'hijau'
                          }
                        >
                          {!item.aktif
                            ? 'Nonaktif'
                            : item.stokMenipis
                              ? 'Menipis'
                              : 'Aman'}
                        </Pill>
                      </div>
                      <div className={styles.barisMeta}>
                        <span>
                          Sisa Stok:{' '}
                          <span className={styles.nilaiTebal}>
                            {formatBerat(item.totalStokKg)} {item.simbolSatuan}
                          </span>
                        </span>
                        <span>{item.jumlahBatchAktif} batch aktif</span>
                      </div>
                    </KartuPanel>
                  ))
                )}
              </div>
            )}

            {tabAktif === 'batch' && (
              <>
                <div className={styles.filterStatusBatch}>
                  {(['Tersedia', 'Habis', 'semua'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`${styles.chipFilter} ${
                        filterStatusBatch === status
                          ? styles.chipFilterAktif
                          : ''
                      }`}
                      onClick={() => setFilterStatusBatch(status)}
                    >
                      {status === 'semua' ? 'Semua' : status}
                    </button>
                  ))}
                </div>

                <div className={styles.daftarKartu}>
                  {batchTersaring.length === 0 ? (
                    <KartuPanel padding="md">
                      <div className={styles.keadaanKosong}>
                        Belum ada batch pada filter ini.
                      </div>
                    </KartuPanel>
                  ) : (
                    batchTersaring.map((batch) => (
                      <KartuPanel key={batch.idBatch} padding="md">
                        <div className={styles.barisAtas}>
                          <div>
                            <div className={styles.judulKartu}>
                              Batch #{batch.idBatch} · {batch.namaBuah}
                            </div>
                            <div className={styles.subjudulKartu}>
                              Masuk {formatTanggal(batch.tanggalMasuk)}
                            </div>
                          </div>
                          <Pill
                            variant={
                              batch.statusBatch === 'Tersedia'
                                ? 'hijau'
                                : 'netral'
                            }
                          >
                            {batch.statusBatch}
                          </Pill>
                        </div>
                        <div className={styles.barisMeta}>
                          <span>
                            Sisa:{' '}
                            <span className={styles.nilaiTebal}>
                              {formatBerat(batch.sisaKg)} /{' '}
                              {formatBerat(batch.jumlahMasukKg)}{' '}
                              {batch.simbolSatuan}
                            </span>
                          </span>
                          <span>
                            {batch.hargaBeliPerKg !== null
                              ? `Beli ${formatRupiah(batch.hargaBeliPerKg)}/${batch.simbolSatuan}`
                              : 'Harga beli -'}
                          </span>
                        </div>
                      </KartuPanel>
                    ))
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </KerangkaHalaman>
  );
}
