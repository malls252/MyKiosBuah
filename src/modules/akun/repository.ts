// [AI] prompt: Import dependensi pool database, error khusus aplikasi, dan tipe data pengguna
import type { PoolClient } from 'pg';
import { jalankanTransaksiDb, query } from '../../lib/db';
import { ErrorBentrok, ErrorTidakDitemukan, ErrorValidasi } from '../../lib/errors';
import type { Pengguna, PenggunaDenganHash, PeranPengguna } from './types';

// [AI] prompt: Fungsi pembantu untuk memetakan baris database snake_case menjadi objek Pengguna (camelCase tanpa passwordHash)
function petakanKePengguna(baris: Record<string, unknown>): Pengguna {
  return {
    idPengguna: baris.id_pengguna as number,
    nama: baris.nama as string,
    email: baris.email as string,
    peran: baris.peran as PeranPengguna,
    noTelepon: (baris.no_telepon as string | null) ?? null,
    alamat: (baris.alamat as string | null) ?? null,
    latitude: baris.latitude !== null && baris.latitude !== undefined ? Number(baris.latitude) : null,
    longitude: baris.longitude !== null && baris.longitude !== undefined ? Number(baris.longitude) : null,
    aktif: baris.aktif as boolean,
  };
}

// [AI] prompt: Fungsi pembantu untuk memetakan baris database menjadi objek PenggunaDenganHash untuk keperluan autentikasi internal
function petakanKePenggunaDenganHash(baris: Record<string, unknown>): PenggunaDenganHash {
  return {
    ...petakanKePengguna(baris),
    passwordHash: baris.password_hash as string,
  };
}

// [AI] prompt: Fungsi cariPenggunaByEmail(email) mencari pengguna berdasarkan email untuk login, mengembalikan PenggunaDenganHash atau null
export async function cariPenggunaByEmail(email: string): Promise<PenggunaDenganHash | null> {
  const sql = `
    SELECT id_pengguna, nama, email, password_hash, peran, no_telepon, alamat, latitude, longitude, aktif
    FROM pengguna
    WHERE email = $1
    LIMIT 1;
  `;
  const hasil = await query(sql, [email]);

  if (hasil.rows.length === 0) {
    return null;
  }

  return petakanKePenggunaDenganHash(hasil.rows[0]);
}

// [AI] prompt: Fungsi cariPenggunaById(id) mencari data publik pengguna berdasarkan id, mengembalikan Pengguna (tanpa hash) atau null
export async function cariPenggunaById(id: number): Promise<Pengguna | null> {
  const sql = `
    SELECT id_pengguna, nama, email, peran, no_telepon, alamat, latitude, longitude, aktif
    FROM pengguna
    WHERE id_pengguna = $1
    LIMIT 1;
  `;
  const hasil = await query(sql, [id]);

  if (hasil.rows.length === 0) {
    return null;
  }

  return petakanKePengguna(hasil.rows[0]);
}

// [AI] prompt: Fungsi buatPengguna(klienOpsional, data) menambahkan pengguna baru dengan parameterized query dan menangani error duplikat email 23505
export async function buatPengguna(
  klienOpsional: PoolClient | undefined,
  data: {
    nama: string;
    email: string;
    passwordHash: string;
    peran: PeranPengguna;
    noTelepon?: string | null;
    alamat?: string | null;
  }
): Promise<Pengguna> {
  const sql = `
    INSERT INTO pengguna (nama, email, password_hash, peran, no_telepon, alamat, aktif)
    VALUES ($1, $2, $3, $4, $5, $6, TRUE)
    RETURNING id_pengguna, nama, email, peran, no_telepon, alamat, latitude, longitude, aktif;
  `;
  const params = [
    data.nama,
    data.email,
    data.passwordHash,
    data.peran,
    data.noTelepon ?? null,
    data.alamat ?? null,
  ];

  try {
    const hasil = klienOpsional
      ? await klienOpsional.query(sql, params)
      : await query(sql, params);

    return petakanKePengguna(hasil.rows[0]);
  } catch (error: unknown) {
    // Tangkap pelanggaran unique constraint pada email (kode PostgreSQL 23505)
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new ErrorBentrok('Email sudah terdaftar');
    }
    throw error;
  }
}

// [AI] prompt: Fungsi daftarAkunKasir() mengambil semua pengguna dengan peran Kasir yang diurutkan berdasarkan nama (tanpa hash)
export async function daftarAkunKasir(): Promise<Pengguna[]> {
  const sql = `
    SELECT id_pengguna, nama, email, peran, no_telepon, alamat, latitude, longitude, aktif
    FROM pengguna
    WHERE peran = 'Kasir'
    ORDER BY nama ASC;
  `;
  const hasil = await query(sql);

  return hasil.rows.map(petakanKePengguna);
}

// [AI] prompt: Fungsi ubahPenggunaKasir(id, data) mengubah nama, noTelepon, atau passwordHash hanya jika pengguna memiliki peran Kasir
export async function ubahPenggunaKasir(
  id: number,
  data: {
    nama?: string;
    noTelepon?: string | null;
    passwordHash?: string;
  }
): Promise<Pengguna> {
  const klausaSet: string[] = [];
  const params: unknown[] = [id];

  if (data.nama !== undefined) {
    params.push(data.nama);
    klausaSet.push(`nama = $${params.length}`);
  }

  if (data.noTelepon !== undefined) {
    params.push(data.noTelepon);
    klausaSet.push(`no_telepon = $${params.length}`);
  }

  if (data.passwordHash !== undefined) {
    params.push(data.passwordHash);
    klausaSet.push(`password_hash = $${params.length}`);
  }

  // Jika tidak ada kolom yang perlu diubah, ambil data pengguna saat ini
  if (klausaSet.length === 0) {
    const kasir = await cariPenggunaById(id);
    if (!kasir || kasir.peran !== 'Kasir') {
      throw new ErrorTidakDitemukan('Akun kasir tidak ditemukan');
    }
    return kasir;
  }

  const sql = `
    UPDATE pengguna
    SET ${klausaSet.join(', ')}
    WHERE id_pengguna = $1 AND peran = 'Kasir'
    RETURNING id_pengguna, nama, email, peran, no_telepon, alamat, latitude, longitude, aktif;
  `;

  const hasil = await query(sql, params);

  if (hasil.rows.length === 0) {
    throw new ErrorTidakDitemukan('Akun kasir tidak ditemukan');
  }

  return petakanKePengguna(hasil.rows[0]);
}

// [AI] prompt: Fungsi setAktifPengguna(id, aktif) mengubah status aktif akun pengguna dan mengembalikan data yang diperbarui
export async function setAktifPengguna(id: number, aktif: boolean): Promise<Pengguna> {
  const sql = `
    UPDATE pengguna
    SET aktif = $2
    WHERE id_pengguna = $1
    RETURNING id_pengguna, nama, email, peran, no_telepon, alamat, latitude, longitude, aktif;
  `;
  const hasil = await query(sql, [id, aktif]);

  if (hasil.rows.length === 0) {
    throw new ErrorTidakDitemukan('Pengguna tidak ditemukan');
  }

  return petakanKePengguna(hasil.rows[0]);
}

// [AI] prompt: Fungsi ubahProfilPengguna(id, data) memperbarui nama, no_telepon, alamat, dan titik koordinat pengguna yang sedang login
export async function ubahProfilPengguna(
  id: number,
  data: {
    nama: string;
    noTelepon: string | null;
    alamat: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }
): Promise<Pengguna> {
  const sql = `
    UPDATE pengguna
    SET nama = $2,
        no_telepon = $3,
        alamat = $4,
        latitude = COALESCE($5, latitude),
        longitude = COALESCE($6, longitude)
    WHERE id_pengguna = $1
    RETURNING id_pengguna, nama, email, peran, no_telepon, alamat, latitude, longitude, aktif;
  `;
  const hasil = await query(sql, [
    id,
    data.nama,
    data.noTelepon,
    data.alamat,
    data.latitude ?? null,
    data.longitude ?? null,
  ]);

  if (hasil.rows.length === 0) {
    throw new ErrorTidakDitemukan('Pengguna tidak ditemukan');
  }

  return petakanKePengguna(hasil.rows[0]);
}

// [AI] prompt: "Simpan hash token reset password baru secara transaksional sambil menonaktifkan token lama yang belum terpakai."
export async function simpanTokenResetPassword(
  idPengguna: number,
  tokenHash: string,
  kedaluwarsaMenit = 15
): Promise<void> {
  await jalankanTransaksiDb(async (client) => {
    await client.query(
      `UPDATE reset_password_token
       SET sudah_dipakai = TRUE
       WHERE id_pengguna = $1 AND sudah_dipakai = FALSE`,
      [idPengguna]
    );

    await client.query(
      `INSERT INTO reset_password_token (id_pengguna, token_hash, kedaluwarsa_pada)
       VALUES ($1, $2, NOW() + make_interval(mins => $3))`,
      [idPengguna, tokenHash, kedaluwarsaMenit]
    );
  });
}

// [AI] prompt: "Periksa apakah hash token reset password masih valid dan belum pernah digunakan."
export async function cekTokenResetAktif(tokenHash: string): Promise<boolean> {
  const hasil = await query(
    `SELECT 1
     FROM reset_password_token
     WHERE token_hash = $1
       AND sudah_dipakai = FALSE
       AND kedaluwarsa_pada > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  return hasil.rows.length > 0;
}

// [AI] prompt: "Verifikasi token reset password secara atomik (sekali pakai dan belum kedaluwarsa) lalu perbarui password_hash pengguna."
export async function pakaiTokenDanResetPassword(
  tokenHash: string,
  passwordHashBaru: string
): Promise<void> {
  await jalankanTransaksiDb(async (client) => {
    const hasilToken = await client.query<{ id_pengguna: number }>(
      `UPDATE reset_password_token
       SET sudah_dipakai = TRUE
       WHERE token_hash = $1
         AND sudah_dipakai = FALSE
         AND kedaluwarsa_pada > NOW()
       RETURNING id_pengguna`,
      [tokenHash]
    );

    if (hasilToken.rows.length === 0) {
      throw new ErrorValidasi('Token reset password tidak valid atau sudah kedaluwarsa');
    }

    const idPengguna = hasilToken.rows[0].id_pengguna;
    const hasilPengguna = await client.query(
      `UPDATE pengguna
       SET password_hash = $2
       WHERE id_pengguna = $1 AND aktif = TRUE`,
      [idPengguna, passwordHashBaru]
    );

    if (hasilPengguna.rowCount === 0) {
      throw new ErrorValidasi('Akun pengguna tidak aktif atau tidak ditemukan');
    }
  });
}
