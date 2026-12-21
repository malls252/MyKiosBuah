// [AI] prompt: "Ubah FormLupaPassword.tsx agar hanya meminta email dan mengirimkan tautan reset ke inbox pengguna tanpa form reset langsung di halaman ini."
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KartuPanel } from '@/components/ui/CardPanel';
import { Tombol } from '@/components/ui/Button';
import styles from './FormLogin.module.css';

export const FormLupaPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [terkirim, setTerkirim] = useState(false);
  const [sedangMemuat, setSedangMemuat] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);

  const tanganiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesanError(null);

    if (!email.trim()) {
      setPesanError('Email wajib diisi.');
      return;
    }

    setSedangMemuat(true);
    try {
      const respons = await fetch('/api/auth/lupa-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
        }),
      });
      const hasil = await respons.json().catch(() => null);

      if (!respons.ok) {
        setPesanError(
          hasil?.error?.pesan || 'Gagal mengirim email reset password. Silakan coba lagi.'
        );
        return;
      }

      setPesanSukses(
        hasil?.data?.pesan ||
          'Jika email terdaftar, tautan atur ulang kata sandi telah dikirim ke email Anda.'
      );
      setTerkirim(true);
    } catch {
      setPesanError('Gagal terhubung ke server. Silakan coba beberapa saat lagi.');
    } finally {
      setSedangMemuat(false);
    }
  };

  return (
    <KartuPanel variant="putih" padding="lg">
      {!terkirim ? (
        <form onSubmit={tanganiSubmit} className={styles.form} noValidate>
          <p className={styles.subjudulInfo}>
            Masukkan alamat <strong>email</strong> akun Anda. Kami akan mengirimkan tautan
            penggantian kata sandi langsung ke kotak masuk email Anda.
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
      ) : (
        <div className={styles.form}>
          <div className={styles.panelSukses} role="status">
            <strong>Cek Email Anda</strong>
            <p style={{ margin: '6px 0 0' }}>{pesanSukses}</p>
          </div>

          <p className={styles.subjudulInfo}>
            Buka email dari <strong>MyKiosBuah</strong> di kotak masuk (atau folder Spam/Promosi),
            lalu klik tombol <strong>Atur Ulang Password</strong> di dalam email tersebut untuk
            mengganti kata sandi Anda (berlaku 15 menit).
          </p>

          <Tombol
            type="button"
            variant="sekunder"
            title="Kirim Ulang ke Email Lain"
            fullWidth
            onClick={() => {
              setTerkirim(false);
              setPesanSukses(null);
              setPesanError(null);
            }}
          />

          <div className={styles.footerForm}>
            <Link href="/login" className={styles.tautan}>
              Kembali ke halaman Masuk
            </Link>
          </div>
        </div>
      )}
    </KartuPanel>
  );
};
