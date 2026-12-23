// [AI] prompt: "Buat KelolaPesanan.tsx Client Component untuk menampilkan pesanan online masuk dan memperbarui status pesanan lewat PATCH /api/pesanan/[id] oleh Kasir."
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatRupiah, formatTanggalWaktu } from '@/lib/format';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { KartuPanel } from '@/components/ui/CardPanel';
import { PetaLokasi } from '@/components/ui/PetaLokasi';
import { Pill, type PillVariant } from '@/components/ui/Pill';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TabFilter } from '@/components/ui/TabFilter';
import { KOORDINAT_KIOS } from '@/modules/pesanan/lib/lokasi';
import type { InfoLokasiPesanan, Pesanan, StatusPesanan } from '@/modules/pesanan/types';
import styles from './KelolaPesanan.module.css';

function warnaStatus(status: StatusPesanan): PillVariant {
  if (status === 'Selesai') return 'hijau';
  if (status === 'Sedang Diantar') return 'kuning';
  return 'netral';
}

// [AI] prompt: "Komponen KelolaPesanan memuat GET /api/pesanan dan memproses perubahan status serta GPS pengantaran oleh Kasir."
export function KelolaPesanan() {
  const [daftar, setDaftar] = useState<Pesanan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatAksi, setGalatAksi] = useState<string | null>(null);
  const [tabStatus, setTabStatus] = useState('Semua');
  const [cari, setCari] = useState('');
  const [memprosesId, setMemprosesId] = useState<number | null>(null);
  const [pesananRuteAktif, setPesananRuteAktif] = useState<Pesanan | null>(null);
  const [sedangSiarGpsId, setSedangSiarGpsId] = useState<number | null>(null);
  const [pesanGps, setPesanGps] = useState<string | null>(null);
  const [memperbaruiLokasi, setMemperbaruiLokasi] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const terakhirKirimRef = useRef<number>(0);

  function hentikanSiarGps() {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSedangSiarGpsId(null);
  }

  useEffect(() => {
    void muatPesanan();
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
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

  async function kirimKoordinatKurir(idPesanan: number, lat: number, lng: number) {
    setMemperbaruiLokasi(true);
    setPesanGps(null);
    try {
      const res = await fetch(`/api/pesanan/${idPesanan}/lokasi`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setPesanGps(json?.error?.pesan ?? 'Gagal memperbarui lokasi kurir');
        return;
      }
      const info: InfoLokasiPesanan | undefined = json?.data;
      if (info) {
        setDaftar((prev) =>
          prev.map((item) =>
            item.idPesanan === idPesanan
              ? {
                  ...item,
                  kurirLat: info.kurirLat,
                  kurirLng: info.kurirLng,
                  lokasiDiperbaruiPada: info.lokasiDiperbaruiPada,
                }
              : item
          )
        );
        setPesananRuteAktif((prev) =>
          prev && prev.idPesanan === idPesanan
            ? {
                ...prev,
                kurirLat: info.kurirLat,
                kurirLng: info.kurirLng,
                lokasiDiperbaruiPada: info.lokasiDiperbaruiPada,
              }
            : prev
        );
      }
    } catch {
      setPesanGps('Gagal terhubung ke server saat memperbarui posisi GPS.');
    } finally {
      setMemperbaruiLokasi(false);
    }
  }

  // [AI] prompt: "Siarkan lokasi GPS perangkat pengantar secara live via watchPosition ke PATCH /api/pesanan/[id]/lokasi dengan jeda minimal 4 detik."
  function mulaiSiarGps(idPesanan: number) {
    if (sedangSiarGpsId === idPesanan) {
      hentikanSiarGps();
      setPesanGps('Siaran GPS live dihentikan.');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setPesanGps('Browser/perangkat ini tidak mendukung pelacakan GPS.');
      return;
    }

    hentikanSiarGps();
    setSedangSiarGpsId(idPesanan);
    setPesanGps('Mengaktifkan GPS live pengantar...');
    terakhirKirimRef.current = 0;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (posisi) => {
        const sekarang = Date.now();
        if (sekarang - terakhirKirimRef.current < 4000) return;
        terakhirKirimRef.current = sekarang;
        setPesanGps('Siaran GPS live aktif — lokasi terkirim ke pembeli.');
        void kirimKoordinatKurir(idPesanan, posisi.coords.latitude, posisi.coords.longitude);
      },
      (err) => {
        setPesanGps(`Gagal membaca GPS (${err.message}). Anda masih bisa mengetuk peta untuk memperbarui posisi.`);
        hentikanSiarGps();
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  }

  async function ubahStatus(idPesanan: number, statusBaru: StatusPesanan): Promise<boolean> {
    setMemprosesId(idPesanan);
    setGalatAksi(null);
    try {
      const payload: {
        statusPesanan: StatusPesanan;
        kurirLat?: number;
        kurirLng?: number;
      } = { statusPesanan: statusBaru };

      if (statusBaru === 'Sedang Diantar') {
        payload.kurirLat = KOORDINAT_KIOS.lat;
        payload.kurirLng = KOORDINAT_KIOS.lng;
      }

      const res = await fetch(`/api/pesanan/${idPesanan}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setGalatAksi(json?.error?.pesan ?? 'Gagal memperbarui status pesanan');
        return false;
      }
      if (statusBaru === 'Selesai' && sedangSiarGpsId === idPesanan) {
        hentikanSiarGps();
      }
      await muatPesanan();
      if (json?.data) {
        setPesananRuteAktif((prev) =>
          prev && prev.idPesanan === idPesanan ? json.data : prev
        );
      }
      return true;
    } catch {
      setGalatAksi('Tidak dapat terhubung ke server');
      return false;
    } finally {
      setMemprosesId(null);
    }
  }

  async function mulaiAntarDenganGps(idPesanan: number) {
    const berhasil = await ubahStatus(idPesanan, 'Sedang Diantar');
    if (berhasil) {
      mulaiSiarGps(idPesanan);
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

      {sedangSiarGpsId !== null && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 12,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          <span>Siaran GPS Live aktif untuk Pesanan #{sedangSiarGpsId}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => {
                const aktifOrder = daftar.find((item) => item.idPesanan === sedangSiarGpsId);
                if (aktifOrder) setPesananRuteAktif(aktifOrder);
              }}
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                border: '1px solid #2e6b3e',
                background: '#ffffff',
                color: '#2e6b3e',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Lihat Rute
            </button>
            <button
              type="button"
              onClick={() => hentikanSiarGps()}
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                border: 'none',
                background: '#dc2626',
                color: '#ffffff',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Matikan GPS
            </button>
          </div>
        </div>
      )}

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
                  {p.metodePengiriman === 'Diantar' && p.statusPesanan !== 'Selesai' && (
                    <Button
                      title={sedangSiarGpsId === p.idPesanan ? 'GPS Live Aktif' : 'Rute & GPS'}
                      variant="sekunder"
                      onClick={() => {
                        setPesanGps(null);
                        setPesananRuteAktif(p);
                      }}
                    />
                  )}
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

      <BottomSheet
        isOpen={pesananRuteAktif !== null}
        onClose={() => setPesananRuteAktif(null)}
        title={pesananRuteAktif ? `Rute Pengantaran #${pesananRuteAktif.idPesanan}` : 'Rute Pengantaran'}
      >
        {pesananRuteAktif && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13, lineHeight: 1.5 }}>
              <div>
                <strong>Pembeli:</strong> {pesananRuteAktif.namaPembeli}
              </div>
              {pesananRuteAktif.noTeleponPembeli && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                  <span>
                    <strong>HP:</strong> {pesananRuteAktif.noTeleponPembeli}
                  </span>
                  <a
                    href={`tel:${pesananRuteAktif.noTeleponPembeli}`}
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#2e6b3e',
                      textDecoration: 'none',
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#f4f7f4',
                      border: '1px solid #dce5dc',
                    }}
                  >
                    Telepon
                  </a>
                  <a
                    href={`https://wa.me/${pesananRuteAktif.noTeleponPembeli.replace(/\D/g, '').replace(/^0/, '62')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#065f46',
                      textDecoration: 'none',
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                    }}
                  >
                    WhatsApp
                  </a>
                </div>
              )}
              {pesananRuteAktif.alamatKirim && (
                <div style={{ marginTop: 4 }}>
                  <strong>Tujuan:</strong> {pesananRuteAktif.alamatKirim}
                </div>
              )}
            </div>

            <PetaLokasi
              mode="rute-live"
              lat={pesananRuteAktif.tujuanLat}
              lng={pesananRuteAktif.tujuanLng}
              kurirLat={pesananRuteAktif.kurirLat}
              kurirLng={pesananRuteAktif.kurirLng}
              lokasiDiperbaruiPada={pesananRuteAktif.lokasiDiperbaruiPada}
              alamatTujuan={pesananRuteAktif.alamatKirim}
              izinkanKlikPetaKurir={pesananRuteAktif.statusPesanan === 'Sedang Diantar'}
              sembunyikanTombolGpsKurir
              onPerbaruiKurir={(lat, lng) =>
                void kirimKoordinatKurir(pesananRuteAktif.idPesanan, lat, lng)
              }
            />

            {pesanGps && (
              <div
                style={{
                  fontSize: 12,
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: '#f1f5f9',
                  color: '#1e293b',
                }}
              >
                {pesanGps}
              </div>
            )}

            {pesananRuteAktif.statusPesanan === 'Sedang Disiapkan' && (
              <Button
                title="Mulai Antar & Siarkan GPS Live"
                variant="utama"
                fullWidth
                loading={memprosesId === pesananRuteAktif.idPesanan}
                onClick={() => void mulaiAntarDenganGps(pesananRuteAktif.idPesanan)}
              />
            )}

            {pesananRuteAktif.statusPesanan === 'Sedang Diantar' && (
              <>
                <Button
                  title={
                    sedangSiarGpsId === pesananRuteAktif.idPesanan
                      ? 'Hentikan Siaran GPS Live'
                      : 'Siarkan Lokasi GPS Pengantar (Live)'
                  }
                  variant={sedangSiarGpsId === pesananRuteAktif.idPesanan ? 'bahaya' : 'utama'}
                  fullWidth
                  loading={memperbaruiLokasi && sedangSiarGpsId !== pesananRuteAktif.idPesanan}
                  onClick={() => mulaiSiarGps(pesananRuteAktif.idPesanan)}
                />
                <Button
                  title="Tandai Selesai (Pesanan Tiba)"
                  variant="sekunder"
                  fullWidth
                  loading={memprosesId === pesananRuteAktif.idPesanan}
                  onClick={() => void ubahStatus(pesananRuteAktif.idPesanan, 'Selesai')}
                />
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                  Tips: Anda juga dapat mengetuk titik mana saja pada peta di atas untuk memperbarui posisi kurir secara manual.
                </p>
              </>
            )}

            <Button
              title="Tutup"
              variant="sekunder"
              fullWidth
              onClick={() => setPesananRuteAktif(null)}
            />
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
