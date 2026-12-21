// [AI] prompt: "Buat PetaLokasiClient.tsx menggunakan Leaflet + OpenStreetMap + OSRM routing untuk memilih titik lokasi GPS akurat pembeli dan memantau rute/posisi live kurir."
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  KOORDINAT_KIOS,
  estimasiMenitAntar,
  hitungJarakKm,
  type Koordinat,
} from '@/modules/pesanan/lib/lokasi';
import styles from './PetaLokasi.module.css';

export interface PetaLokasiProps {
  mode: 'pilih' | 'rute-live';
  lat?: number | null;
  lng?: number | null;
  kurirLat?: number | null;
  kurirLng?: number | null;
  lokasiDiperbaruiPada?: string | null;
  alamatTujuan?: string | null;
  onPilihLokasi?: (lat: number, lng: number, alamatTerdeteksi?: string) => void;
  onPerbaruiKurir?: (lat: number, lng: number) => void;
  izinkanKlikPetaKurir?: boolean;
  sembunyikanTombolGpsKurir?: boolean;
}

function buatIkonPin(kelas: string, simbol: string, judul: string): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div class="${kelas}" title="${judul}">${simbol}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

export function PetaLokasiClient({
  mode,
  lat,
  lng,
  kurirLat,
  kurirLng,
  lokasiDiperbaruiPada,
  onPilihLokasi,
  onPerbaruiKurir,
  izinkanKlikPetaKurir = false,
  sembunyikanTombolGpsKurir = false,
}: PetaLokasiProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerTujuanRef = useRef<L.Marker | null>(null);
  const markerKiosRef = useRef<L.Marker | null>(null);
  const markerKurirRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const [mencariGps, setMencariGps] = useState(false);
  const [galatGps, setGalatGps] = useState<string | null>(null);
  const [kataCari, setKataCari] = useState('');
  const [sedangCariAlamat, setSedangCariAlamat] = useState(false);
  const [jarakRuteKm, setJarakRuteKm] = useState<number | null>(null);
  const [etaMenit, setEtaMenit] = useState<number | null>(null);

  const latTujuan = lat ?? KOORDINAT_KIOS.lat;
  const lngTujuan = lng ?? KOORDINAT_KIOS.lng;
  const posisiKurir: Koordinat = {
    lat: kurirLat ?? KOORDINAT_KIOS.lat,
    lng: kurirLng ?? KOORDINAT_KIOS.lng,
  };

  // Inisialisasi peta Leaflet satu kali
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [latTujuan, lngTujuan],
      zoom: mode === 'pilih' ? 15 : 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerTujuanRef.current = null;
      markerKiosRef.current = null;
      markerKurirRef.current = null;
      routeLineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Kelola marker & klik peta untuk mode 'pilih'
  const terapkanPinDenganAlamat = useCallback(
    async (latBaru: number, lngBaru: number) => {
      onPilihLokasi?.(latBaru, lngBaru);
      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latBaru}&lon=${lngBaru}&accept-language=id`
        );
        const geo = await resp.json().catch(() => null);
        if (geo?.display_name) {
          onPilihLokasi?.(latBaru, lngBaru, String(geo.display_name).slice(0, 250));
        }
      } catch {
        // Abaikan bila reverse geocoding gagal
      }
    },
    [onPilihLokasi]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (mode === 'pilih') {
      if (!markerTujuanRef.current) {
        const marker = L.marker([latTujuan, lngTujuan], {
          draggable: true,
          icon: buatIkonPin(styles.pinPembeli, '📍', 'Titik Pengiriman Anda'),
        }).addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          const latBaru = Math.round(pos.lat * 1000000) / 1000000;
          const lngBaru = Math.round(pos.lng * 1000000) / 1000000;
          void terapkanPinDenganAlamat(latBaru, lngBaru);
        });
        markerTujuanRef.current = marker;
      } else {
        markerTujuanRef.current.setLatLng([latTujuan, lngTujuan]);
      }

      const tanganiKlik = (e: L.LeafletMouseEvent) => {
        const latBaru = Math.round(e.latlng.lat * 1000000) / 1000000;
        const lngBaru = Math.round(e.latlng.lng * 1000000) / 1000000;
        markerTujuanRef.current?.setLatLng([latBaru, lngBaru]);
        void terapkanPinDenganAlamat(latBaru, lngBaru);
      };

      map.on('click', tanganiKlik);
      return () => {
        map.off('click', tanganiKlik);
      };
    }

    // Mode 'rute-live'
    if (!markerKiosRef.current) {
      markerKiosRef.current = L.marker([KOORDINAT_KIOS.lat, KOORDINAT_KIOS.lng], {
        icon: buatIkonPin(styles.pinKios, '🏪', KOORDINAT_KIOS.nama),
      })
        .bindPopup(`<strong>${KOORDINAT_KIOS.nama}</strong><br/>${KOORDINAT_KIOS.alamat}`)
        .addTo(map);
    }

    if (!markerTujuanRef.current) {
      markerTujuanRef.current = L.marker([latTujuan, lngTujuan], {
        icon: buatIkonPin(styles.pinPembeli, '📍', 'Lokasi Pembeli'),
      })
        .bindPopup('<strong>Titik Pembeli</strong>')
        .addTo(map);
    } else {
      markerTujuanRef.current.setLatLng([latTujuan, lngTujuan]);
    }

    if (!markerKurirRef.current) {
      markerKurirRef.current = L.marker([posisiKurir.lat, posisiKurir.lng], {
        icon: buatIkonPin(styles.pinKurir, '🛵', 'Posisi Kurir Live'),
      })
        .bindPopup('<strong>Kurir Sedang Mengantar</strong>')
        .addTo(map);
    } else {
      markerKurirRef.current.setLatLng([posisiKurir.lat, posisiKurir.lng]);
    }

    if (izinkanKlikPetaKurir && onPerbaruiKurir) {
      const klikKurir = (e: L.LeafletMouseEvent) => {
        const latK = Math.round(e.latlng.lat * 1000000) / 1000000;
        const lngK = Math.round(e.latlng.lng * 1000000) / 1000000;
        onPerbaruiKurir(latK, lngK);
      };
      map.on('click', klikKurir);
      return () => {
        map.off('click', klikKurir);
      };
    }
  }, [
    mode,
    latTujuan,
    lngTujuan,
    posisiKurir.lat,
    posisiKurir.lng,
    onPilihLokasi,
    terapkanPinDenganAlamat,
    onPerbaruiKurir,
    izinkanKlikPetaKurir,
  ]);

  // Ambil rute jalan dari OSRM & sesuaikan bounds peta pada mode 'rute-live'
  const kurirLatSekarang = posisiKurir.lat;
  const kurirLngSekarang = posisiKurir.lng;

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'rute-live') return;

    let aktif = true;
    const controller = new AbortController();

    async function muatRute() {
      const asalKurir = { lat: kurirLatSekarang, lng: kurirLngSekarang };
      const fallbackJarak = hitungJarakKm(asalKurir, { lat: latTujuan, lng: lngTujuan });
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${kurirLngSekarang},${kurirLatSekarang};${lngTujuan},${latTujuan}?overview=full&geometries=geojson`;
        const res = await fetch(url, { signal: controller.signal });
        const json = await res.json().catch(() => null);
        const route = json?.routes?.[0];
        if (!aktif || !mapRef.current) return;

        if (route?.geometry?.coordinates && Array.isArray(route.geometry.coordinates)) {
          const coords: [number, number][] = route.geometry.coordinates.map(
            (c: [number, number]) => [c[1], c[0]]
          );
          if (routeLineRef.current) {
            routeLineRef.current.remove();
          }
          routeLineRef.current = L.polyline(coords, {
            color: '#2563eb',
            weight: 5,
            opacity: 0.85,
          }).addTo(mapRef.current);

          const jarakKm = Math.round((Number(route.distance) / 1000) * 100) / 100;
          const menit = Math.max(1, Math.round(Number(route.duration) / 60));
          setJarakRuteKm(jarakKm);
          setEtaMenit(menit);

          const bounds = L.latLngBounds(coords);
          bounds.extend([KOORDINAT_KIOS.lat, KOORDINAT_KIOS.lng]);
          mapRef.current.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
          return;
        }
      } catch {
        // Fallback garis lurus bila OSRM tidak terjangkau
      }

      if (!aktif || !mapRef.current) return;
      if (routeLineRef.current) {
        routeLineRef.current.remove();
      }
      const garisLurus: [number, number][] = [
        [kurirLatSekarang, kurirLngSekarang],
        [latTujuan, lngTujuan],
      ];
      routeLineRef.current = L.polyline(garisLurus, {
        color: '#2563eb',
        weight: 4,
        dashArray: '8 6',
      }).addTo(mapRef.current);
      setJarakRuteKm(fallbackJarak);
      setEtaMenit(estimasiMenitAntar(fallbackJarak));
      const bounds = L.latLngBounds(garisLurus);
      bounds.extend([KOORDINAT_KIOS.lat, KOORDINAT_KIOS.lng]);
      mapRef.current.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
    }

    void muatRute();
    return () => {
      aktif = false;
      controller.abort();
    };
  }, [mode, latTujuan, lngTujuan, kurirLatSekarang, kurirLngSekarang]);

  // [AI] prompt: "Cari alamat/nama jalan via Nominatim dan pusatkan peta ke hasil pertama."
  async function cariAlamatDiPeta() {
    const q = kataCari.trim();
    if (q.length < 3) {
      setGalatGps('Masukkan minimal 3 huruf nama jalan, perumahan, atau patokan.');
      return;
    }
    setGalatGps(null);
    setSedangCariAlamat(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=id&limit=1&accept-language=id`;
      const resp = await fetch(url);
      const list = await resp.json().catch(() => null);
      const hasil = Array.isArray(list) ? list[0] : null;
      if (!hasil?.lat || !hasil?.lon) {
        setGalatGps('Lokasi tidak ditemukan. Coba kata kunci jalan/kota yang lebih umum.');
        return;
      }
      const latBaru = Math.round(Number(hasil.lat) * 1000000) / 1000000;
      const lngBaru = Math.round(Number(hasil.lon) * 1000000) / 1000000;
      mapRef.current?.flyTo([latBaru, lngBaru], 17, { duration: 0.8 });
      markerTujuanRef.current?.setLatLng([latBaru, lngBaru]);
      onPilihLokasi?.(
        latBaru,
        lngBaru,
        hasil.display_name ? String(hasil.display_name).slice(0, 250) : undefined
      );
    } catch {
      setGalatGps('Gagal mencari lokasi. Anda dapat menggeser pin secara manual di peta.');
    } finally {
      setSedangCariAlamat(false);
    }
  }

  function pusatkanKeKios() {
    setGalatGps(null);
    mapRef.current?.flyTo([KOORDINAT_KIOS.lat, KOORDINAT_KIOS.lng], 15, { duration: 0.7 });
    markerTujuanRef.current?.setLatLng([KOORDINAT_KIOS.lat, KOORDINAT_KIOS.lng]);
    onPilihLokasi?.(KOORDINAT_KIOS.lat, KOORDINAT_KIOS.lng);
  }

  async function deteksiLokasiSaya() {
    setGalatGps(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGalatGps('Browser Anda tidak mendukung fitur GPS lokasi otomatis.');
      return;
    }

    setMencariGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const latBaru = Math.round(pos.coords.latitude * 1000000) / 1000000;
        const lngBaru = Math.round(pos.coords.longitude * 1000000) / 1000000;

        if (mapRef.current) {
          mapRef.current.flyTo([latBaru, lngBaru], 17, { duration: 0.8 });
        }

        if (mode === 'pilih') {
          let alamatTerdeteksi: string | undefined;
          try {
            const resp = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latBaru}&lon=${lngBaru}&accept-language=id`
            );
            const geo = await resp.json().catch(() => null);
            if (geo?.display_name) {
              alamatTerdeteksi = String(geo.display_name).slice(0, 250);
            }
          } catch {
            // Alamat tetap bisa diisi manual jika reverse geocoding gagal
          }
          markerTujuanRef.current?.setLatLng([latBaru, lngBaru]);
          onPilihLokasi?.(latBaru, lngBaru, alamatTerdeteksi);
        } else if (mode === 'rute-live') {
          onPerbaruiKurir?.(latBaru, lngBaru);
        }
        setMencariGps(false);
      },
      (err) => {
        setMencariGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGalatGps('Izin lokasi ditolak browser. Aktifkan izin lokasi lalu coba lagi, atau ketuk peta secara manual.');
        } else {
          setGalatGps('Gagal mendeteksi lokasi GPS akurat. Silakan ketuk/geser pin di peta.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${posisiKurir.lat},${posisiKurir.lng}&destination=${latTujuan},${lngTujuan}&travelmode=driving`;

  const waktuUpdate = lokasiDiperbaruiPada
    ? new Date(lokasiDiperbaruiPada).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Belum ada';

  return (
    <div className={styles.wadah}>
      {mode === 'pilih' ? (
        <>
          <div className={styles.toolbar}>
            <button
              type="button"
              className={styles.btnGps}
              onClick={() => void deteksiLokasiSaya()}
              disabled={mencariGps}
            >
              <span>📍</span>
              <span>{mencariGps ? 'Mendeteksi GPS...' : 'Gunakan Lokasi Saya Saat Ini'}</span>
            </button>
            <button type="button" className={styles.btnMaps} onClick={pusatkanKeKios}>
              🏪 Pasuruan
            </button>
          </div>
          <div className={styles.cariBar}>
            <input
              type="text"
              className={styles.cariInput}
              placeholder="Cari jalan / kelurahan (mis. Alun-alun Pasuruan)..."
              value={kataCari}
              onChange={(e) => setKataCari(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void cariAlamatDiPeta();
                }
              }}
              disabled={sedangCariAlamat}
            />
            <button
              type="button"
              className={styles.btnCari}
              onClick={() => void cariAlamatDiPeta()}
              disabled={sedangCariAlamat}
            >
              {sedangCariAlamat ? 'Cari...' : 'Cari'}
            </button>
          </div>
        </>
      ) : (
        <div className={styles.toolbar}>
          {onPerbaruiKurir && !sembunyikanTombolGpsKurir && (
            <button
              type="button"
              className={styles.btnGps}
              onClick={() => void deteksiLokasiSaya()}
              disabled={mencariGps}
            >
              <span>🛵</span>
              <span>{mencariGps ? 'Mengirim GPS...' : 'Perbarui Lokasi Kurir (GPS)'}</span>
            </button>
          )}
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.btnMaps}
            style={{ width: sembunyikanTombolGpsKurir ? '100%' : undefined }}
          >
            Buka Navigasi Google Maps
          </a>
        </div>
      )}

      {galatGps && <div className={styles.galatGps}>{galatGps}</div>}

      <div
        ref={containerRef}
        className={`${styles.petaBox} ${mode === 'rute-live' ? styles.petaTinggi : ''}`}
      />

      {mode === 'pilih' ? (
        <>
          <div
            className={`${styles.infoBaris} ${
              lat !== null && lat !== undefined && lng !== null && lng !== undefined
                ? styles.infoSiap
                : styles.infoPeringatan
            }`}
          >
            <span>
              {lat !== null && lat !== undefined && lng !== null && lng !== undefined
                ? `✅ Titik antar siap (${lat.toFixed(5)}, ${lng.toFixed(5)})`
                : '⚠️ Pin lokasi belum ditandai (klik GPS, cari jalan, atau ketuk peta)'}
            </span>
          </div>
          <p className={styles.catatanKecil}>
            Ketuk tombol hijau untuk GPS otomatis, cari nama jalan, atau seret pin merah 📍 langsung di peta.
          </p>
        </>
      ) : (
        <>
          <div className={styles.infoStats}>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Jarak Rute</span>
              <span className={styles.statNilai}>
                {jarakRuteKm !== null ? `${jarakRuteKm.toLocaleString('id-ID')} km` : '...'}
              </span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Estimasi Tiba</span>
              <span className={styles.statNilai}>
                {etaMenit !== null ? `± ${etaMenit} menit` : '...'}
              </span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Update Live</span>
              <span className={styles.statNilai}>{waktuUpdate}</span>
            </div>
          </div>
          <p className={styles.catatanKecil}>
            🏪 Kios Mansur Buah • 🛵 Posisi Kurir Live • 📍 Titik Tujuan Pembeli
            {izinkanKlikPetaKurir
              ? ' — Ketuk peta atau aktifkan GPS untuk memperbarui posisi kurir secara live.'
              : ''}
          </p>
        </>
      )}
    </div>
  );
}
