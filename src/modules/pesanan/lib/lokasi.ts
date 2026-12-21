// [AI] prompt: "Buat helper lokasi.ts berisi koordinat Kios Mansur Buah Pasuruan, kalkulasi jarak Haversine (km), dan estimasi waktu tempuh pengantaran."
export interface Koordinat {
  lat: number;
  lng: number;
}

export const KOORDINAT_KIOS = {
  lat: -7.6453,
  lng: 112.9075,
  nama: 'Kios Mansur Buah (Pasuruan)',
  alamat: 'Jl. Panglima Sudirman No. 21, Pasuruan',
} as const;

export function hitungJarakKm(asal: Koordinat, tujuan: Koordinat): number {
  const R = 6371;
  const dLat = ((tujuan.lat - asal.lat) * Math.PI) / 180;
  const dLng = ((tujuan.lng - asal.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((asal.lat * Math.PI) / 180) *
      Math.cos((tujuan.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function estimasiMenitAntar(jarakKm: number): number {
  // Kecepatan rata-rata pengantaran motor dalam kota ~25 km/jam + waktu serah terima 2 menit
  return Math.max(2, Math.round((jarakKm / 25) * 60 + 2));
}
