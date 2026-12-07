// [AI] prompt: "Buat halaman /admin/stok-masuk untuk Super Admin mencatat penerimaan stok masuk baru, melihat riwayat stok_masuk, dan meninjau detail batch tiap penerimaan."
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { KerangkaHalaman } from '@/components/layout/PageLayout';
import { LembarBawah } from '@/components/ui/BottomSheet';
import { Tombol } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Pill } from '@/components/ui/Pill';
import { JudulSeksi } from '@/components/ui/SectionHeader';
import type { BuahAktif } from '@/modules/master/types';
import { FormStokMasuk } from '@/modules/stok/components/FormStokMasuk';
import type {
  BuatStokMasukInput,
  StokMasukDetail,
  StokMasukHeader,
} from '@/modules/stok/types';
import styles from './stok-masuk.module.css';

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

// [AI] prompt: "Komponen HalamanAdminStokMasuk untuk mencatat penerimaan stok masuk dan menampilkan riwayat penerimaan."
export default function HalamanAdminStokMasuk() {
  const [riwayatMasuk, setRiwayatMasuk] = useState<StokMasukHeader[]>([]);
  const [daftarBuahAktif, setDaftarBuahAktif] = useState<BuahAktif[]>([]);
  const [sedangMemuat, setSedangMemuat] = useState(true);
  const [kataKunciCari, setKataKunciCari] = useState('');

  const [bukaModalTambah, setBukaModalTambah] = useState(false);
  const [memprosesSimpan, setMemprosesSimpan] = useState(false);
  const [errorSimpan, setErrorSimpan] = useState<string | null>(null);

  const [detailTerpilih, setDetailTerpilih] = useState<StokMasukDetail | null>(
    null
  );
  const [sedangMemuatDetail, setSedangMemuatDetail] = useState(false);

  const muatData = useCallback(async (tampilkanLoading = true) => {
    if (tampilkanLoading) {
      setSedangMemuat(true);
    }
    try {
      const [resMasuk, resBuah] = await Promise.all([
        fetch('/api/stok-masuk'),
        fetch('/api/buah?aktif=true'),
      ]);

      const jsonMasuk = await resMasuk.json();
      const jsonBuah = await resBuah.json();

      setRiwayatMasuk(jsonMasuk.data || []);
      setDaftarBuahAktif(jsonBuah.data || []);
    } catch {
      console.error('Gagal memuat data stok masuk');
    } finally {
      setSedangMemuat(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => muatData(false));
  }, [muatData]);

  const tanganiSimpanStokMasuk = async (payload: BuatStokMasukInput) => {
    setMemprosesSimpan(true);
    setErrorSimpan(null);
    try {
      const res = await fetch('/api/stok-masuk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorSimpan(json.error?.pesan || 'Gagal menyimpan penerimaan stok');
        setMemprosesSimpan(false);
        return;
      }

      setBukaModalTambah(false);
      await muatData();
    } catch {
      setErrorSimpan('Gagal terhubung ke server');
    } finally {
      setMemprosesSimpan(false);
    }
  };

  const bukaDetailRiwayat = async (idStokMasuk: number) => {
    setSedangMemuatDetail(true);
    setDetailTerpilih(null);
    try {
      const res = await fetch(`/api/stok-masuk/${idStokMasuk}`);
      const json = await res.json();
      if (res.ok && json.data) {
        setDetailTerpilih(json.data);
      }
    } catch {
      console.error('Gagal memuat detail penerimaan stok');
    } finally {
      setSedangMemuatDetail(false);
    }
  };

  const kataKunci = kataKunciCari.trim().toLowerCase();
  const riwayatTersaring = riwayatMasuk.filter((item) => {
    if (!kataKunci) return true;
    return (
      item.namaPengguna.toLowerCase().includes(kataKunci) ||
      `#${item.idStokMasuk}`.includes(kataKunci) ||
      (item.catatan || '').toLowerCase().includes(kataKunci)
    );
  });

  return (
    <KerangkaHalaman
      title="Stok Masuk"
      peran="admin"
      chipKiri={{ baris1: 'STOK', baris2: 'Masuk' }}
      chipKanan={{
        baris1: 'RIWAYAT',
        baris2: `${riwayatMasuk.length} Nota`,
      }}
    >
      <div className={styles.wadah}>
        <JudulSeksi
          title="Penerimaan Stok Masuk"
          action={
            <Tombol
              variant="utama"
              title="+ Catat Stok"
              onClick={() => {
                setErrorSimpan(null);
                setBukaModalTambah(true);
              }}
            />
          }
        />

        <div className={styles.barisSubmenu}>
          <Link
            href="/admin/stok"
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-primary, #2e6b3e)',
              textDecoration: 'none',
            }}
          >
            Lihat Daftar Batch &amp; Sisa Stok FIFO &rarr;
          </Link>
        </div>

        <div className={styles.barisCari}>
          <input
            type="text"
            className={styles.inputCari}
            placeholder="Cari #nota, nama pencatat, atau catatan..."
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

        {sedangMemuat ? (
          <KartuPanel padding="md">
            <div className={styles.keadaanKosong}>
              Memuat riwayat stok masuk...
            </div>
          </KartuPanel>
        ) : (
          <div className={styles.daftarKartu}>
            {riwayatTersaring.length === 0 ? (
              <KartuPanel padding="md">
                <div className={styles.keadaanKosong}>
                  Belum ada riwayat penerimaan stok masuk.
                </div>
              </KartuPanel>
            ) : (
              riwayatTersaring.map((sm) => (
                <KartuPanel
                  key={sm.idStokMasuk}
                  padding="md"
                  onClick={() => bukaDetailRiwayat(sm.idStokMasuk)}
                >
                  <div className={styles.barisAtas}>
                    <div>
                      <div className={styles.judulKartu}>
                        Penerimaan #{sm.idStokMasuk}
                      </div>
                      <div className={styles.subjudulKartu}>
                        {formatTanggal(sm.tanggalMasuk)} · Oleh{' '}
                        {sm.namaPengguna}
                      </div>
                    </div>
                    <Pill variant="netral">{sm.jumlahBatch} Batch</Pill>
                  </div>
                  {sm.catatan && (
                    <div className={styles.subjudulKartu}>{sm.catatan}</div>
                  )}
                  <div className={styles.barisMeta}>
                    <span>
                      Total:{' '}
                      <span className={styles.nilaiTebal}>
                        {formatBerat(sm.totalKg)} kg
                      </span>
                    </span>
                    <span className={styles.nilaiTebal}>
                      {sm.totalBiaya !== null
                        ? formatRupiah(sm.totalBiaya)
                        : 'Biaya -'}
                    </span>
                  </div>
                </KartuPanel>
              ))
            )}
          </div>
        )}
      </div>

      <LembarBawah
        isOpen={bukaModalTambah}
        onClose={() => setBukaModalTambah(false)}
        title="Catat Stok Masuk Baru"
      >
        <FormStokMasuk
          daftarBuahAktif={daftarBuahAktif}
          memproses={memprosesSimpan}
          errorServer={errorSimpan}
          onSubmit={tanganiSimpanStokMasuk}
          onBatal={() => setBukaModalTambah(false)}
        />
      </LembarBawah>

      <LembarBawah
        isOpen={sedangMemuatDetail || detailTerpilih !== null}
        onClose={() => setDetailTerpilih(null)}
        title={
          detailTerpilih
            ? `Detail Penerimaan #${detailTerpilih.idStokMasuk}`
            : 'Memuat Detail...'
        }
      >
        {sedangMemuatDetail ? (
          <div className={styles.keadaanKosong}>Memuat detail batch...</div>
        ) : detailTerpilih ? (
          <div className={styles.detailModal}>
            <div className={styles.detailMeta}>
              <div>
                Tanggal:{' '}
                <strong>{formatTanggal(detailTerpilih.tanggalMasuk)}</strong>
              </div>
              <div>
                Dicatat oleh: <strong>{detailTerpilih.namaPengguna}</strong>
              </div>
              <div>
                Total Biaya:{' '}
                <strong>
                  {detailTerpilih.totalBiaya !== null
                    ? formatRupiah(detailTerpilih.totalBiaya)
                    : '-'}
                </strong>
              </div>
              {detailTerpilih.catatan && (
                <div>Catatan: {detailTerpilih.catatan}</div>
              )}
            </div>

            {detailTerpilih.batch.map((b) => (
              <KartuPanel key={b.idBatch} variant="abu" padding="sm">
                <div className={styles.barisAtas}>
                  <div>
                    <div className={styles.judulKartu}>
                      Batch #{b.idBatch} · {b.namaBuah}
                    </div>
                    <div className={styles.subjudulKartu}>
                      Masuk {formatBerat(b.jumlahMasukKg)} {b.simbolSatuan} · Sisa{' '}
                      {formatBerat(b.sisaKg)} {b.simbolSatuan}
                    </div>
                  </div>
                  <Pill
                    variant={b.statusBatch === 'Tersedia' ? 'hijau' : 'netral'}
                  >
                    {b.statusBatch}
                  </Pill>
                </div>
              </KartuPanel>
            ))}
          </div>
        ) : null}
      </LembarBawah>
    </KerangkaHalaman>
  );
}
