// [AI] prompt: "Buat tests/security/security.test.ts untuk menguji ketahanan terhadap SQL injection (query berparameter), validasi skema Zod, integritas token JWT, serta audit statis kode sumber."
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { skemaLogin, skemaRegistrasi, skemaUbahProfil } from '@/modules/akun/schema';
import { skemaBuatPesanan } from '@/modules/pesanan/schema';
import { skemaBuatTransaksi } from '@/modules/transaksi/schema';
import { buatToken, verifikasiToken } from '@/lib/jwt';
import { cariPenggunaByEmail } from '@/modules/akun/repository';
import { ambilDaftarPesanan } from '@/modules/pesanan/repository';

const SQLI_PAYLOADS = [
  "' OR '1'='1",
  "admin@kiosbuah.test' OR 1=1 --",
  "'; DROP TABLE pengguna; --",
  "' UNION SELECT 1,2,3,4 --",
];

describe('Pengujian Keamanan & Ketahanan SQL Injection', () => {
  it('skemaLogin menolak string SQL injection yang bukan format email valid', () => {
    for (const payload of SQLI_PAYLOADS) {
      const hasil = skemaLogin.safeParse({
        email: payload,
        password: 'Password123!',
      });
      expect(hasil.success).toBe(false);
    }
  });

  it('skemaRegistrasi dan skemaUbahProfil menolak input nama/telepon/password tidak aman atau di luar batas', () => {
    const regBad = skemaRegistrasi.safeParse({
      nama: 'A',
      email: "' OR '1'='1",
      password: '123',
    });
    expect(regBad.success).toBe(false);

    const profilBad = skemaUbahProfil.safeParse({
      nama: 'Budi Santoso',
      noTelepon: "0812'; DROP TABLE pengguna;--",
      alamat: 'Jl. Ahmad Yani No. 5',
    });
    expect(profilBad.success).toBe(false);
  });

  it('skemaBuatPesanan dan skemaBuatTransaksi menolak ID negatif, non-integer, atau item kosong', () => {
    const pesananBad = skemaBuatPesanan.safeParse({
      item: [{ idBuah: -1, beratKg: 1 }],
      metodePengiriman: 'Ambil di Kios',
      metodeBayar: 'Tunai',
    });
    expect(pesananBad.success).toBe(false);

    const transaksiBad = skemaBuatTransaksi.safeParse({
      item: [{ idBuah: 1.5, beratKg: 1 }],
      metodeBayar: 'Tunai',
      uangDiterima: 50000,
    });
    expect(transaksiBad.success).toBe(false);
  });

  it('verifikasiToken menolak token yang dimodifikasi atau bertanda tangan tidak sah', async () => {
    const tokenAsli = await buatToken({
      idPengguna: 1,
      nama: 'Ali Mansur',
      peran: 'Super Admin',
    });

    const bagian = tokenAsli.split('.');
    expect(bagian).toHaveLength(3);

    // Ubah payload menjadi peran lain tanpa memperbarui tanda tangan
    const payloadPalsu = Buffer.from(
      JSON.stringify({ idPengguna: 99, nama: 'Penyerang', peran: 'Super Admin' })
    ).toString('base64url');
    const tokenDimodifikasi = `${bagian[0]}.${payloadPalsu}.${bagian[2]}`;

    const hasil = await verifikasiToken(tokenDimodifikasi);
    expect(hasil).toBeNull();
  });

  it('query repository berparameter memperlakukan payload SQL injection murni sebagai literal string tanpa eksekusi SQL', async () => {
    for (const payload of SQLI_PAYLOADS) {
      const user = await cariPenggunaByEmail(payload);
      expect(user).toBeNull();

      const daftar = await ambilDaftarPesanan({
        cari: payload,
        limit: 5,
        offset: 0,
      });
      expect(Array.isArray(daftar)).toBe(true);
      expect(daftar).toHaveLength(0);
    }
  }, 15000);

  it('audit statis: seluruh kode src/ bebas dari innerHTML, dangerouslySetInnerHTML, eval, dan new Function', () => {
    const rootSrc = path.resolve(process.cwd(), 'src');
    const kumpulkanFile = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...kumpulkanFile(full));
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          files.push(full);
        }
      }
      return files;
    };

    const semuaFile = kumpulkanFile(rootSrc);
    expect(semuaFile.length).toBeGreaterThan(10);

    for (const file of semuaFile) {
      const isi = fs.readFileSync(file, 'utf8');
      expect(isi).not.toMatch(/dangerouslySetInnerHTML/);
      expect(isi).not.toMatch(/\.innerHTML\s*=/);
      expect(isi).not.toMatch(/\beval\s*\(/);
      expect(isi).not.toMatch(/\bnew\s+Function\s*\(/);
    }
  });
});
