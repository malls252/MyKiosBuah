// [AI] prompt: "Buat LaporanPenjualanAdmin.tsx Client Component untuk menampilkan laporan penjualan harian dan bulanan pada halaman Super Admin."
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { formatRupiah } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Pill } from '@/components/ui/Pill';
import { JudulSeksi } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import {
  dapatkanBulanIniJakarta,
  dapatkanHariIniJakarta,
  geserBulanYm,
  geserTanggalYmd,
  hitungPersentase,
} from '@/modules/laporan/hitung';
import type { LaporanPenjualan, ModeLaporan } from '@/modules/laporan/types';
import styles from './LaporanPenjualanAdmin.module.css';

function formatBerat(kg: number): string {
  return Number(kg).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

function formatJamWib(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

function formatTanggalPendek(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function escapeCsvCell(nilai: string | number): string {
  const str = String(nilai);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// [AI] prompt: "Komponen LaporanPenjualanAdmin menampilkan tab Harian dan Bulanan, ringkasan omzet, komposisi metode bayar, tren harian, buah terlaris, dan ekspor CSV."
export function LaporanPenjualanAdmin() {
  const [mode, setMode] = useState<ModeLaporan>('harian');
  const [tanggal, setTanggal] = useState<string>('');
  const [bulan, setBulan] = useState<string>('');
  const [reloadKe, setReloadKe] = useState<number>(0);

  const [laporan, setLaporan] = useState<LaporanPenjualan | null>(null);
  const [memuat, setMemuat] = useState<boolean>(true);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setTanggal((prev) => prev || dapatkanHariIniJakarta(0));
      setBulan((prev) => prev || dapatkanBulanIniJakarta(0));
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const periodeTarget = mode === 'harian' ? tanggal : bulan;
    if (!periodeTarget) return;

    let aktif = true;
    const muat = async () => {
      setMemuat(true);
      setGalat(null);
      try {
        const param =
          mode === 'harian'
            ? `mode=harian&tanggal=${encodeURIComponent(periodeTarget)}`
            : `mode=bulanan&bulan=${encodeURIComponent(periodeTarget)}`;
        const res = await fetch(`/api/laporan?${param}`);
        const json = await res.json();
        if (!aktif) return;

        if (!res.ok) {
          setGalat(json?.error?.pesan ?? 'Gagal memuat laporan penjualan.');
          return;
        }
        setLaporan(json.data as LaporanPenjualan);
      } catch {
        if (!aktif) return;
        setGalat('Tidak dapat terhubung ke server.');
      } finally {
        if (aktif) {
          setMemuat(false);
        }
      }
    };

    void muat();
    return () => {
      aktif = false;
    };
  }, [mode, tanggal, bulan, reloadKe]);

  const tanganiUnduhCsv = useCallback(() => {
    if (!laporan) return;
    const baris: string[] = [];
    baris.push(['Laporan Penjualan MyKiosBuah', laporan.mode.toUpperCase(), laporan.periode].map(escapeCsvCell).join(','));
    baris.push('');
    baris.push(['Ringkasan', 'Nilai'].join(','));
    baris.push(['Total Pendapatan', laporan.ringkasan.totalPendapatan].map(escapeCsvCell).join(','));
    baris.push(['Pendapatan Kasir', laporan.ringkasan.pendapatanKasir].map(escapeCsvCell).join(','));
    baris.push(['Pendapatan Pesanan Online', laporan.ringkasan.pendapatanOnline].map(escapeCsvCell).join(','));
    baris.push(['Total Transaksi Kasir', laporan.ringkasan.totalTransaksiKasir].map(escapeCsvCell).join(','));
    baris.push(['Total Pesanan Online', laporan.ringkasan.totalPesananOnline].map(escapeCsvCell).join(','));
    baris.push(['Total Berat Terjual (kg)', laporan.ringkasan.totalBeratKg].map(escapeCsvCell).join(','));
    baris.push(['Pembayaran Tunai', laporan.ringkasan.pendapatanTunai].map(escapeCsvCell).join(','));
    baris.push(['Pembayaran QRIS', laporan.ringkasan.pendapatanQris].map(escapeCsvCell).join(','));
    baris.push('');

    if (laporan.mode === 'bulanan') {
      baris.push(['Tanggal', 'Kasir (Rp)', 'Online (Rp)', 'Total (Rp)', 'Jumlah Transaksi', 'Berat (kg)'].map(escapeCsvCell).join(','));
      for (const h of laporan.rincianHarian) {
        baris.push(
          [h.tanggal, h.pendapatanKasir, h.pendapatanOnline, h.totalPendapatan, h.jumlahTransaksi, h.totalBeratKg]
            .map(escapeCsvCell)
            .join(',')
        );
      }
      baris.push('');
    } else {
      baris.push(['Sumber', 'ID', 'Waktu', 'Kasir/Pembeli', 'Metode Bayar', 'Status', 'Total (Rp)', 'Item'].map(escapeCsvCell).join(','));
      for (const a of laporan.daftarAktivitas) {
        baris.push(
          [a.sumber, a.id, `${formatJamWib(a.waktu)} WIB`, a.pihak, a.metodeBayar, a.status ?? '-', a.total, a.ringkasanItem]
            .map(escapeCsvCell)
            .join(',')
        );
      }
      baris.push('');
    }

    baris.push(['Buah Terjual', 'Satuan', 'Total Terjual', 'Jumlah Baris', 'Total Pendapatan (Rp)'].map(escapeCsvCell).join(','));
    for (const b of laporan.buahTerlaris) {
      baris.push(
        [b.namaBuah, b.simbolSatuan, b.totalBeratKg, b.jumlahTransaksi, b.totalPendapatan]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const blob = new Blob([baris.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-penjualan-${laporan.mode}-${laporan.periode}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [laporan]);

  const hariIni = useMemo(() => dapatkanHariIniJakarta(0), []);
  const kemarin = useMemo(() => dapatkanHariIniJakarta(-1), []);
  const bulanIni = useMemo(() => dapatkanBulanIniJakarta(0), []);
  const bulanLalu = useMemo(() => dapatkanBulanIniJakarta(-1), []);

  const ringkasan = laporan?.ringkasan;
  const persenTunai = ringkasan
    ? hitungPersentase(ringkasan.pendapatanTunai, ringkasan.totalPendapatan)
    : 0;
  const persenQris = ringkasan
    ? hitungPersentase(ringkasan.pendapatanQris, ringkasan.totalPendapatan)
    : 0;

  const maksPendapatanHarian = useMemo(() => {
    if (!laporan?.rincianHarian.length) return 0;
    return Math.max(...laporan.rincianHarian.map((r) => r.totalPendapatan), 1);
  }, [laporan]);

  const maksPendapatanBuah = useMemo(() => {
    if (!laporan?.buahTerlaris.length) return 0;
    return Math.max(...laporan.buahTerlaris.map((b) => b.totalPendapatan), 1);
  }, [laporan]);

  return (
    <div className={styles.wadah}>
      <JudulSeksi
        title="Laporan Penjualan"
        subtitle={laporan ? laporan.labelPeriode : 'Rekap harian & bulanan'}
        action={
          <button
            type="button"
            className={styles.btnCsv}
            disabled={!laporan || memuat}
            onClick={tanganiUnduhCsv}
          >
            Ekspor CSV
          </button>
        }
      />

      <TabFilter
        tabs={[
          { id: 'harian', label: 'Harian' },
          { id: 'bulanan', label: 'Per Bulan' },
        ]}
        activeTab={mode}
        onChange={(id) => setMode(id as ModeLaporan)}
      />

      {/* Panel Pilih Periode */}
      <KartuPanel variant="putih" padding="sm">
        <div className={styles.panelPeriode}>
          {mode === 'harian' ? (
            <>
              <div className={styles.barisChip}>
                <button
                  type="button"
                  className={`${styles.chip} ${tanggal === hariIni ? styles.chipAktif : ''}`}
                  onClick={() => setTanggal(hariIni)}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  className={`${styles.chip} ${tanggal === kemarin ? styles.chipAktif : ''}`}
                  onClick={() => setTanggal(kemarin)}
                >
                  Kemarin
                </button>
              </div>
              <div className={styles.barisNavigasiTanggal}>
                <button
                  type="button"
                  className={styles.btnGeser}
                  aria-label="Hari sebelumnya"
                  onClick={() => setTanggal((prev) => geserTanggalYmd(prev || hariIni, -1))}
                >
                  ‹
                </button>
                <input
                  type="date"
                  className={styles.inputPeriode}
                  value={tanggal}
                  onChange={(e) => {
                    if (e.target.value) setTanggal(e.target.value);
                  }}
                  aria-label="Pilih tanggal laporan"
                />
                <button
                  type="button"
                  className={styles.btnGeser}
                  aria-label="Hari berikutnya"
                  onClick={() => setTanggal((prev) => geserTanggalYmd(prev || hariIni, 1))}
                >
                  ›
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={styles.barisChip}>
                <button
                  type="button"
                  className={`${styles.chip} ${bulan === bulanIni ? styles.chipAktif : ''}`}
                  onClick={() => setBulan(bulanIni)}
                >
                  Bulan Ini
                </button>
                <button
                  type="button"
                  className={`${styles.chip} ${bulan === bulanLalu ? styles.chipAktif : ''}`}
                  onClick={() => setBulan(bulanLalu)}
                >
                  Bulan Lalu
                </button>
              </div>
              <div className={styles.barisNavigasiTanggal}>
                <button
                  type="button"
                  className={styles.btnGeser}
                  aria-label="Bulan sebelumnya"
                  onClick={() => setBulan((prev) => geserBulanYm(prev || bulanIni, -1))}
                >
                  ‹
                </button>
                <input
                  type="month"
                  className={styles.inputPeriode}
                  value={bulan}
                  onChange={(e) => {
                    if (e.target.value) setBulan(e.target.value);
                  }}
                  aria-label="Pilih bulan laporan"
                />
                <button
                  type="button"
                  className={styles.btnGeser}
                  aria-label="Bulan berikutnya"
                  onClick={() => setBulan((prev) => geserBulanYm(prev || bulanIni, 1))}
                >
                  ›
                </button>
              </div>
            </>
          )}
        </div>
      </KartuPanel>

      {memuat ? (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.keadaanKosong}>Memuat data laporan penjualan...</div>
        </KartuPanel>
      ) : galat ? (
        <KartuPanel variant="abu" padding="md">
          <div className={styles.keadaanError}>
            <p>{galat}</p>
            <Button
              title="Coba Lagi"
              variant="sekunder"
              onClick={() => setReloadKe((n) => n + 1)}
            />
          </div>
        </KartuPanel>
      ) : laporan && ringkasan ? (
        <>
          {/* Kartu Hero Omzet */}
          <div className={styles.kartuHero}>
            <div className={styles.heroHeader}>
              <div>
                <span className={styles.heroLabel}>
                  Total Omzet {mode === 'harian' ? 'Harian' : 'Bulanan'}
                </span>
                <div className={styles.heroNilai}>{formatRupiah(ringkasan.totalPendapatan)}</div>
              </div>
              <span className={styles.heroBadge}>
                {ringkasan.totalTransaksi} transaksi
              </span>
            </div>

            <div className={styles.heroChannelGrid}>
              <div className={styles.heroChannelBox}>
                <span className={styles.channelLabel}>Kasir (POS)</span>
                <strong className={styles.channelNilai}>
                  {formatRupiah(ringkasan.pendapatanKasir)}
                </strong>
                <span className={styles.channelSub}>
                  {ringkasan.totalTransaksiKasir} transaksi
                </span>
              </div>
              <div className={styles.heroChannelBox}>
                <span className={styles.channelLabel}>Pesanan Online</span>
                <strong className={styles.channelNilai}>
                  {formatRupiah(ringkasan.pendapatanOnline)}
                </strong>
                <span className={styles.channelSub}>
                  {ringkasan.totalPesananOnline} pesanan
                </span>
              </div>
            </div>
          </div>

          {/* Grid Metrik 2x2 */}
          <div className={styles.gridMetrik}>
            <KartuPanel variant="putih" padding="sm">
              <div className={styles.metrikBox}>
                <span className={styles.metrikLabel}>Total Berat Terjual</span>
                <strong className={styles.metrikNilai}>
                  {formatBerat(ringkasan.totalBeratKg)} kg
                </strong>
                <span className={styles.metrikSub}>Gabungan kasir &amp; online</span>
              </div>
            </KartuPanel>

            <KartuPanel variant="putih" padding="sm">
              <div className={styles.metrikBox}>
                <span className={styles.metrikLabel}>Rata-rata / Transaksi</span>
                <strong className={styles.metrikNilai}>
                  {ringkasan.totalTransaksi > 0
                    ? formatRupiah(Math.round(ringkasan.totalPendapatan / ringkasan.totalTransaksi))
                    : formatRupiah(0)}
                </strong>
                <span className={styles.metrikSub}>
                  {ringkasan.totalDiskon > 0 || ringkasan.totalBiayaAntar > 0
                    ? `Diskon ${formatRupiah(ringkasan.totalDiskon)}`
                    : 'Nilai rata-rata'}
                </span>
              </div>
            </KartuPanel>

            <KartuPanel variant="putih" padding="sm">
              <div className={styles.metrikBox}>
                <span className={styles.metrikLabel}>Pembayaran Tunai</span>
                <strong className={styles.metrikNilai}>
                  {formatRupiah(ringkasan.pendapatanTunai)}
                </strong>
                <span className={styles.metrikSub}>{persenTunai}% dari omzet</span>
              </div>
            </KartuPanel>

            <KartuPanel variant="putih" padding="sm">
              <div className={styles.metrikBox}>
                <span className={styles.metrikLabel}>Pembayaran QRIS</span>
                <strong className={styles.metrikNilai}>
                  {formatRupiah(ringkasan.pendapatanQris)}
                </strong>
                <span className={styles.metrikSub}>{persenQris}% dari omzet</span>
              </div>
            </KartuPanel>
          </div>

          {/* Komposisi Pembayaran */}
          {ringkasan.totalPendapatan > 0 && (
            <KartuPanel variant="putih" padding="md">
              <div className={styles.komposisiHeader}>
                <strong>Komposisi Metode Pembayaran</strong>
                <span>Tunai {persenTunai}% • QRIS {persenQris}%</span>
              </div>
              <div className={styles.progressTrack} aria-label="Proporsi Tunai dan QRIS">
                <div
                  className={styles.progressTunai}
                  style={{ width: `${persenTunai}%` }}
                />
                <div
                  className={styles.progressQris}
                  style={{ width: `${persenQris}%` }}
                />
              </div>
              <div className={styles.legendaBar}>
                <span className={styles.legendaItem}>
                  <i className={styles.dotTunai} /> Tunai
                </span>
                <span className={styles.legendaItem}>
                  <i className={styles.dotQris} /> QRIS
                </span>
              </div>
            </KartuPanel>
          )}

          {/* Khusus Mode Bulanan: Rincian Harian dalam Bulan */}
          {mode === 'bulanan' && (
            <div className={styles.seksi}>
              <JudulSeksi
                title="Rincian Harian Bulan Ini"
                subtitle={
                  laporan.rincianHarian.length > 0
                    ? `${laporan.rincianHarian.length} hari ada penjualan • Ketuk baris untuk lihat detail harian`
                    : 'Belum ada transaksi pada bulan ini'
                }
              />
              {laporan.rincianHarian.length === 0 ? (
                <KartuPanel variant="abu" padding="md">
                  <div className={styles.keadaanKosong}>
                    Belum ada penjualan tercatat pada bulan {laporan.labelPeriode}.
                  </div>
                </KartuPanel>
              ) : (
                <KartuPanel variant="putih" padding="md">
                  <div className={styles.daftarBaris}>
                    {laporan.rincianHarian.map((hari) => {
                      const lebar = Math.max(
                        6,
                        Math.round((hari.totalPendapatan / maksPendapatanHarian) * 100)
                      );
                      return (
                        <button
                          key={hari.tanggal}
                          type="button"
                          className={styles.barisHari}
                          onClick={() => {
                            setTanggal(hari.tanggal);
                            setMode('harian');
                          }}
                        >
                          <div className={styles.barisHariAtas}>
                            <span className={styles.tanggalPendek}>
                              {formatTanggalPendek(hari.tanggal)}
                            </span>
                            <span className={styles.nominalTebal}>
                              {formatRupiah(hari.totalPendapatan)}
                            </span>
                          </div>
                          <div className={styles.batangBg}>
                            <div
                              className={styles.batangIsi}
                              style={{ width: `${lebar}%` }}
                            />
                          </div>
                          <div className={styles.barisHariMeta}>
                            <span>
                              {hari.jumlahTransaksi} trx • {formatBerat(hari.totalBeratKg)} kg
                            </span>
                            <span>
                              Kasir {formatRupiah(hari.pendapatanKasir)} · Online{' '}
                              {formatRupiah(hari.pendapatanOnline)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </KartuPanel>
              )}
            </div>
          )}

          {/* Rekap Penjualan Per Buah */}
          <div className={styles.seksi}>
            <JudulSeksi
              title="Rekap Penjualan Per Buah"
              subtitle={`${laporan.buahTerlaris.length} jenis buah terjual`}
            />
            {laporan.buahTerlaris.length === 0 ? (
              <KartuPanel variant="abu" padding="md">
                <div className={styles.keadaanKosong}>
                  Belum ada buah terjual pada periode ini.
                </div>
              </KartuPanel>
            ) : (
              <KartuPanel variant="putih" padding="md">
                <div className={styles.daftarBaris}>
                  {laporan.buahTerlaris.map((buah, idx) => {
                    const lebar = Math.max(
                      6,
                      Math.round((buah.totalPendapatan / maksPendapatanBuah) * 100)
                    );
                    return (
                      <div key={buah.idBuah} className={styles.barisBuah}>
                        <div className={styles.barisBuahAtas}>
                          <div className={styles.buahKiri}>
                            <span className={styles.peringkat}>{idx + 1}</span>
                            <div>
                              <div className={styles.namaBuah}>{buah.namaBuah}</div>
                              <div className={styles.subBuah}>
                                {formatBerat(buah.totalBeratKg)} {buah.simbolSatuan} •{' '}
                                {buah.jumlahTransaksi}x dibeli
                              </div>
                            </div>
                          </div>
                          <span className={styles.nominalTebal}>
                            {formatRupiah(buah.totalPendapatan)}
                          </span>
                        </div>
                        <div className={styles.batangBg}>
                          <div
                            className={styles.batangBuah}
                            style={{ width: `${lebar}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </KartuPanel>
            )}
          </div>

          {/* Khusus Mode Harian: Daftar Transaksi & Pesanan */}
          {mode === 'harian' && (
            <div className={styles.seksi}>
              <JudulSeksi
                title="Daftar Transaksi & Pesanan"
                subtitle={`${laporan.daftarAktivitas.length} aktivitas tercatat`}
              />
              {laporan.daftarAktivitas.length === 0 ? (
                <KartuPanel variant="abu" padding="md">
                  <div className={styles.keadaanKosong}>
                    Belum ada transaksi kasir maupun pesanan online pada tanggal ini.
                  </div>
                </KartuPanel>
              ) : (
                <div className={styles.daftarKartu}>
                  {laporan.daftarAktivitas.map((akt) => (
                    <KartuPanel
                      key={`${akt.sumber}-${akt.id}`}
                      variant="putih"
                      padding="md"
                    >
                      <div className={styles.aktivitasAtas}>
                        <div>
                          <div className={styles.aktivitasJudul}>
                            {akt.sumber === 'Kasir' ? 'Transaksi' : 'Pesanan'} #{akt.id}
                          </div>
                          <div className={styles.aktivitasMeta}>
                            {formatJamWib(akt.waktu)} WIB • {akt.pihak}
                          </div>
                        </div>
                        <strong className={styles.nominalHijau}>
                          {formatRupiah(akt.total)}
                        </strong>
                      </div>

                      <p className={styles.aktivitasItem}>{akt.ringkasanItem}</p>

                      <div className={styles.aktivitasBadgeRow}>
                        <Pill variant={akt.sumber === 'Kasir' ? 'hijau' : 'kuning'}>
                          {akt.sumber === 'Kasir' ? 'Kasir POS' : 'Pesanan Online'}
                        </Pill>
                        <Pill variant="netral">{akt.metodeBayar}</Pill>
                        {akt.status && <Pill variant="netral">{akt.status}</Pill>}
                      </div>
                    </KartuPanel>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
