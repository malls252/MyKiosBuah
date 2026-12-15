// [AI] prompt: "Buat helper gambarBuah.ts untuk memetakan nama buah ke aset gambar SVG di /buah/ serta badge promo/kesegaran untuk katalog pembeli."

const PETA_GAMBAR_BUAH: Array<{ kataKunci: string; path: string; beratPerBijiKg: number }> = [
  { kataKunci: 'apel', path: '/buah/apel-studio.jpg', beratPerBijiKg: 0.2 },
  { kataKunci: 'jeruk', path: '/buah/jeruk-studio.jpg', beratPerBijiKg: 0.15 },
  { kataKunci: 'pisang', path: '/buah/pisang-studio.jpg', beratPerBijiKg: 0.15 },
  { kataKunci: 'mangga', path: '/buah/mangga-studio.jpg', beratPerBijiKg: 0.4 },
  { kataKunci: 'anggur', path: '/buah/anggur-studio.jpg', beratPerBijiKg: 0.25 },
  { kataKunci: 'semangka', path: '/buah/semangka-studio.jpg', beratPerBijiKg: 3 },
  { kataKunci: 'melon', path: '/buah/melon-studio.jpg', beratPerBijiKg: 1.5 },
  { kataKunci: 'pepaya', path: '/buah/pepaya-studio.jpg', beratPerBijiKg: 1.2 },
  { kataKunci: 'alpukat', path: '/buah/alpukat-studio.jpg', beratPerBijiKg: 0.35 },
  { kataKunci: 'nanas', path: '/buah/nanas-studio.jpg', beratPerBijiKg: 0.8 },
];

export function dapatkanGambarBuah(namaBuah: string): string {
  const lower = namaBuah.toLowerCase();
  const cocok = PETA_GAMBAR_BUAH.find((item) => lower.includes(item.kataKunci));
  return cocok ? cocok.path : '/buah/default.svg';
}

export function dapatkanBeratPerBijiKg(namaBuah: string): number {
  const lower = namaBuah.toLowerCase();
  const cocok = PETA_GAMBAR_BUAH.find((item) => lower.includes(item.kataKunci));
  return cocok ? cocok.beratPerBijiKg : 0.25;
}

export function formatEstimasiBeratBiji(beratPerBijiKg: number): string {
  if (beratPerBijiKg < 1) {
    return `~${Math.round(beratPerBijiKg * 1000)} g/biji`;
  }
  return `~${beratPerBijiKg.toLocaleString('id-ID')} kg/biji`;
}

export function dapatkanTagPromoBuah(namaBuah: string): string | null {
  const lower = namaBuah.toLowerCase();
  if (lower.includes('jeruk') || lower.includes('mangga') || lower.includes('semangka')) {
    return 'Panen Segar';
  }
  if (lower.includes('apel') || lower.includes('anggur')) {
    return 'Terlaris';
  }
  return null;
}
