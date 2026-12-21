// [AI] prompt: "Buat FormLupaPassword.tsx 2 langkah (verifikasi email + nomor HP terdaftar, lalu atur password baru) dengan desain selaras FormLogin."
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Tombol } from '@/components/ui/Button';
import styles from './FormLogin.module.css';

export const FormLupaPassword: React.FC = () => {
  const router = useRouter();

  const [tahap, setTahap] = useState<'verifikasi' | 'atur-password'>('verifikasi');
  const [email, setEmail] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [namaAkun, setNamaAkun] = useState('');
  const [kedaluwarsaMenit, setKedaluwarsaMenit] = useState(15);

  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [lihatPassword, setLihatPassword] = useState(false);

  const [sedangMemuat, setSedangMemuat] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);

  const tanganiVerifikasi = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesanError(null);

    if (!email.trim() || !noTelepon.trim()) {
      setPesanError('Email dan nomor HP terdaftar wajib diisi.');
      return;
    }

    setSedangMemuat(true);
    try {
      const respons = await fetch('/api/auth/lupa-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          noTelepon: noTelepon.trim(),
        }),
      });
      const hasil = await respons.json().catch(() => null);

      if (!respons.ok) {
        setPesanError(
          hasil?.error?.pesan || 'Gagal memverifikasi akun. Periksa email dan nomor HP Anda.'
        );
        return;
      }

      setResetToken(hasil.data.resetToken);
      setNamaAkun(hasil.data.nama || email.trim());
      setKedaluwarsaMenit(hasil.data.kedaluwarsaMenit || 15);
      setTahap('atur-password');
    } catch {
      setPesanError('Gagal terhubung ke server. Silakan coba beberapa saat lagi.');
    } finally {
      setSedangMemuat(false);
    }
  };

  const tanganiResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesanError(null);

    if (passwordBaru.length < 8) {
      setPesanError('Password baru minimal 8 karakter dan mengandung huruf serta angka.');
      return;
    }

    if (passwordBaru !== konfirmasiPassword) {
      setPesanError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setSedangMemuat(true);
    try {
      const respons = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: resetToken,
          passwordBaru,
        }),
      });
      const hasil = await respons.json().catch(() => null);

      if (!respons.ok) {
        setPesanError(hasil?.error?.pesan || 'Gagal memperbarui password. Silakan ulangi proses.');
        return;
      }

      router.push('/login?reset=1');
    } catch {
      setPesanError('Gagal terhubung ke server. Silakan coba beberapa saat lagi.');
    } finally {
      setSedangMemuat(false);
    }
  };

  return (
    <KartuPanel variant="putih" padding="lg">
      {tahap === 'verifikasi' ? (
        <form onSubmit={tanganiVerifikasi} className={styles.form} noValidate>
          <p className={styles.subjudulInfo}>
            Masukkan <strong>email</strong> dan <strong>nomor HP</strong> yang terdaftar pada akun
            Anda untuk membuat password baru.
          </p>

          <div className={styles.kelompokInput}>
            <label htmlFor="lupa-email" className={styles.label}>
              Email Terdaftar
            </label>
            <input
              id="lupa-email"
              type="email"
              className={styles.input}
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={sedangMemuat}
              autoComplete="email"
              required
            />
          </div>

          <div className={styles.kelompokInput}>
            <label htmlFor="lupa-telepon" className={styles.label}>
              Nomor HP Terdaftar
            </label>
            <input
              id="lupa-telepon"
              type="tel"
              className={styles.input}
              placeholder="0812xxxxxxxx"
              value={noTelepon}
              onChange={(e) => setNoTelepon(e.target.value)}
              disabled={sedangMemuat}
              autoComplete="tel"
              required
            />
          </div>

          {pesanError && (
            <div className={styles.panelError} role="alert">
              {pesanError}
            </div>
          )}

          <Tombol
            type="submit"
            variant="utama"
            title={sedangMemuat ? 'Memverifikasi...' : 'Lanjutkan Reset Password'}
            fullWidth
            loading={sedangMemuat}
            disabled={sedangMemuat}
          />

          <p className={styles.catatanBantuan}>
            Belum menyimpan nomor HP di akun atau lupa email? Hubungi Super Admin kios untuk
            bantuan pemulihan akun.
          </p>

          <div className={styles.footerForm}>
            <Link href="/login" className={styles.tautan}>
              Kembali ke halaman Masuk
            </Link>
          </div>
        </form>
      ) : (
        <form onSubmit={tanganiResetPassword} className={styles.form} noValidate>
          <div className={styles.panelSukses} role="status">
            Akun <strong>{namaAkun}</strong> terverifikasi. Silakan buat password baru (berlaku{' '}
            {kedaluwarsaMenit} menit).
          </div>

          <div className={styles.kelompokInput}>
            <label htmlFor="reset-password-baru" className={styles.label}>
              Password Baru
            </label>
            <div className={styles.inputWrapper}>
              <input
                id="reset-password-baru"
                type={lihatPassword ? 'text' : 'password'}
                className={`${styles.input} ${styles.inputPassword}`}
                placeholder="Minimal 8 karakter (huruf & angka)"
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                disabled={sedangMemuat}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className={styles.tombolLihat}
                onClick={() => setLihatPassword((prev) => !prev)}
                aria-label={lihatPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                tabIndex={-1}
              >
                {lihatPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className={styles.kelompokInput}>
            <label htmlFor="reset-konfirmasi-password" className={styles.label}>
              Konfirmasi Password Baru
            </label>
            <input
              id="reset-konfirmasi-password"
              type={lihatPassword ? 'text' : 'password'}
              className={styles.input}
              placeholder="Ulangi password baru"
              value={konfirmasiPassword}
              onChange={(e) => setKonfirmasiPassword(e.target.value)}
              disabled={sedangMemuat}
              autoComplete="new-password"
              required
            />
          </div>

          {pesanError && (
            <div className={styles.panelError} role="alert">
              {pesanError}
            </div>
          )}

          <Tombol
            type="submit"
            variant="utama"
            title={sedangMemuat ? 'Menyimpan...' : 'Simpan Password Baru'}
            fullWidth
            loading={sedangMemuat}
            disabled={sedangMemuat}
          />

          <div className={styles.footerForm}>
            <Link href="/login" className={styles.tautan}>
              Batal, kembali ke halaman Masuk
            </Link>
          </div>
        </form>
      )}
    </KartuPanel>
  );
};
