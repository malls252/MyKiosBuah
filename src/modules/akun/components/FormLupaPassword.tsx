// [AI] prompt: "Perbarui FormLupaPassword.tsx agar hanya meminta email dan mengirimkan tautan reset password langsung ke kotak masuk email pengguna."
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Tombol } from '@/components/ui/Button';
import styles from './FormLogin.module.css';

export const FormLupaPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [terkirimKe, setTerkirimKe] = useState<string | null>(null);
  const [sedangMemuat, setSedangMemuat] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);

  const tanganiKirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesanError(null);

    if (!email.trim()) {
      setPesanError('Alamat email wajib diisi.');
      return;
    }

    setSedangMemuat(true);
    try {
      const respons = await fetch('/api/auth/lupa-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const hasil = await respons.json().catch(() => null);

      if (!respons.ok) {
        setPesanError(
          hasil?.error?.pesan ||
            'Gagal mengirim email atur ulang password. Pastikan server email telah dikonfigurasi.'
        );
        return;
      }

      setTerkirimKe(email.trim());
    } catch {
      setPesanError('Gagal terhubung ke server. Silakan coba beberapa saat lagi.');
    } finally {
      setSedangMemuat(false);
    }
  };

  return (
    <KartuPanel variant="putih" padding="lg">
      {terkirimKe ? (
        <div className={styles.form}>
          <div className={styles.panelSukses} role="status">
            Tautan atur ulang password telah dikirim ke email <strong>{terkirimKe}</strong> (jika
            terdaftar di sistem).
          </div>

          <p className={styles.subjudulInfo}>
            Silakan buka kotak masuk email Anda (termasuk folder <strong>Spam</strong> atau{' '}
            <strong>Promosi</strong>), lalu klik tombol <strong>Atur Ulang Password</strong> di
            dalam email tersebut dalam waktu <strong>15 menit</strong>.
          </p>

          <Tombol
            type="button"
            variant="sekunder"
            title="Kirim Ulang dengan Email Lain"
            fullWidth
            onClick={() => {
              setTerkirimKe(null);
              setPesanError(null);
            }}
          />

          <div className={styles.footerForm}>
            <Link href="/login" className={styles.tautan}>
              Kembali ke halaman Masuk
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={tanganiKirim} className={styles.form} noValidate>
          <p className={styles.subjudulInfo}>
            Masukkan alamat <strong>email</strong> akun Anda. Kami akan mengirimkan tautan atur
            ulang password langsung ke email Anda.
          </p>

          <div className={styles.kelompokInput}>
            <label htmlFor="lupa-email" className={styles.label}>
              Email Akun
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

          {pesanError && (
            <div className={styles.panelError} role="alert">
              {pesanError}
            </div>
          )}

          <Tombol
            type="submit"
            variant="utama"
            title={sedangMemuat ? 'Mengirim Email...' : 'Kirim Tautan ke Email'}
            fullWidth
            loading={sedangMemuat}
            disabled={sedangMemuat}
          />

          <div className={styles.footerForm}>
            <Link href="/login" className={styles.tautan}>
              Kembali ke halaman Masuk
            </Link>
          </div>
        </form>
      )}
    </KartuPanel>
  );
};
