// [AI] prompt: "Buat halaman /profil untuk Pembeli Online melihat dan memperbarui profil (nama, alamat, nomor HP) melalui GET/PATCH /api/akun/profil."
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KerangkaHalaman } from "@/components/layout/PageLayout";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CardPanel } from "@/components/ui/CardPanel";
import { Pill } from "@/components/ui/Pill";
import { Button } from "@/components/ui/Button";
import { PetaLokasi } from "@/components/ui/PetaLokasi";
import type { Pengguna } from "@/modules/akun/types";
import styles from "./page.module.css";

// [AI] prompt: "Komponen HalamanProfilPembeli untuk menampilkan dan menyimpan perubahan profil pembeli online."
export default function HalamanProfilPembeli() {
  const router = useRouter();
  const [profil, setProfil] = useState<Pengguna | null>(null);
  const [nama, setNama] = useState("");
  const [noTelepon, setNoTelepon] = useState("");
  const [alamat, setAlamat] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [saranAlamatPeta, setSaranAlamatPeta] = useState<string | null>(null);

  const [sedangMemuat, setSedangMemuat] = useState(true);
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [pesanError, setPesanError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Profil Saya — MyKiosBuah";
    let aktif = true;

    async function muatProfil() {
      try {
        const res = await fetch("/api/akun/profil");
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(json?.error?.pesan || "Gagal memuat profil pengguna.");
        }
        if (aktif && json?.data) {
          const data: Pengguna = json.data;
          setProfil(data);
          setNama(data.nama || "");
          setNoTelepon(data.noTelepon || "");
          setAlamat(data.alamat || "");
          setLatitude(data.latitude ?? null);
          setLongitude(data.longitude ?? null);
        }
      } catch (err) {
        if (aktif) {
          setPesanError((err as Error).message || "Gagal terhubung ke server.");
        }
      } finally {
        if (aktif) {
          setSedangMemuat(false);
        }
      }
    }

    muatProfil();
    return () => {
      aktif = false;
    };
  }, []);

  const tanganiSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesanSukses(null);
    setPesanError(null);

    if (nama.trim().length < 2) {
      setPesanError("Nama lengkap minimal 2 karakter.");
      return;
    }

    setSedangSimpan(true);
    try {
      const res = await fetch("/api/akun/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: nama.trim(),
          noTelepon: noTelepon.trim() || null,
          alamat: alamat.trim() || null,
          latitude,
          longitude,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error?.pesan || "Gagal memperbarui profil.");
      }

      const dataTerbaru: Pengguna = json.data;
      setProfil(dataTerbaru);
      setNama(dataTerbaru.nama || "");
      setNoTelepon(dataTerbaru.noTelepon || "");
      setAlamat(dataTerbaru.alamat || "");
      setLatitude(dataTerbaru.latitude ?? null);
      setLongitude(dataTerbaru.longitude ?? null);
      setPesanSukses("Profil Anda berhasil diperbarui.");
      router.refresh();
    } catch (err) {
      setPesanError((err as Error).message || "Terjadi kesalahan saat menyimpan.");
    } finally {
      setSedangSimpan(false);
    }
  };

  const inisial = (profil?.nama || nama || "P")
    .split(" ")
    .filter(Boolean)
    .map((k) => k[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <KerangkaHalaman
      title="Profil Saya"
      peran="pembeli"
      namaPengguna={profil?.nama || "Pelanggan"}
      chipKiri={{ baris1: "KIOS", baris2: "Pasuruan" }}
      chipKanan={{ baris1: "AKUN", baris2: "Pembeli" }}
    >
      <div className={styles.wadah}>
        <SectionHeader
          title="Profil Pengguna"
          subtitle="Kelola nama, nomor HP, dan alamat pengiriman"
        />

        {sedangMemuat ? (
          <CardPanel variant="abu" padding="md">
            <p className={styles.teksStatus}>Memuat data profil...</p>
          </CardPanel>
        ) : (
          <>
            <CardPanel variant="putih" padding="md">
              <div className={styles.kartuRingkas}>
                <div className={styles.avatar}>{inisial}</div>
                <div className={styles.infoRingkas}>
                  <span className={styles.namaRingkas}>
                    {profil?.nama || "Pelanggan"}
                  </span>
                  <span className={styles.emailRingkas}>{profil?.email || "-"}</span>
                  <div>
                    <Pill variant="hijau">{profil?.peran || "Pembeli"}</Pill>
                  </div>
                </div>
              </div>
            </CardPanel>

            <CardPanel variant="putih" padding="md">
              <form className={styles.form} onSubmit={tanganiSimpan} noValidate>
                {pesanSukses && (
                  <div className={styles.panelSukses} role="status">
                    {pesanSukses}
                  </div>
                )}

                {pesanError && (
                  <div className={styles.panelError} role="alert">
                    {pesanError}
                  </div>
                )}

                <div className={styles.kelompokInput}>
                  <label htmlFor="profil-nama" className={styles.label}>
                    Nama Lengkap
                  </label>
                  <input
                    id="profil-nama"
                    type="text"
                    className={styles.input}
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    maxLength={100}
                    disabled={sedangSimpan}
                    required
                  />
                </div>

                <div className={styles.kelompokInput}>
                  <label htmlFor="profil-email" className={styles.label}>
                    Email
                  </label>
                  <input
                    id="profil-email"
                    type="email"
                    className={`${styles.input} ${styles.inputReadonly}`}
                    value={profil?.email || ""}
                    readOnly
                    disabled
                  />
                  <span className={styles.catatanKecil}>
                    Email digunakan untuk masuk dan tidak dapat diubah.
                  </span>
                </div>

                <div className={styles.kelompokInput}>
                  <label htmlFor="profil-telepon" className={styles.label}>
                    Nomor HP / Telepon
                  </label>
                  <input
                    id="profil-telepon"
                    type="tel"
                    className={styles.input}
                    value={noTelepon}
                    onChange={(e) => setNoTelepon(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    maxLength={20}
                    disabled={sedangSimpan}
                  />
                </div>

                <div className={styles.kelompokInput}>
                  <label htmlFor="profil-alamat" className={styles.label}>
                    Alamat Pengiriman
                  </label>
                  <textarea
                    id="profil-alamat"
                    className={styles.textarea}
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Alamat lengkap rumah atau kantor"
                    maxLength={255}
                    disabled={sedangSimpan}
                  />
                  <div style={{ marginTop: 10 }}>
                    <PetaLokasi
                      mode="pilih"
                      lat={latitude}
                      lng={longitude}
                      alamatTujuan={alamat}
                      onPilihLokasi={(latBaru, lngBaru, alamatTerdeteksi) => {
                        setLatitude(latBaru);
                        setLongitude(lngBaru);
                        if (alamatTerdeteksi) {
                          if (!alamat.trim()) {
                            setAlamat(alamatTerdeteksi);
                            setSaranAlamatPeta(null);
                          } else if (alamatTerdeteksi !== alamat.trim()) {
                            setSaranAlamatPeta(alamatTerdeteksi);
                          }
                        }
                      }}
                    />
                    {saranAlamatPeta && (
                      <button
                        type="button"
                        onClick={() => {
                          setAlamat(saranAlamatPeta);
                          setSaranAlamatPeta(null);
                        }}
                        style={{
                          marginTop: 8,
                          width: "100%",
                          textAlign: "left",
                          padding: "8px 10px",
                          borderRadius: 10,
                          border: "1px dashed #2e6b3e",
                          background: "#f4f7f4",
                          color: "#1b4332",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        📍 Pakai alamat hasil pin: &ldquo;{saranAlamatPeta}&rdquo;
                      </button>
                    )}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="utama"
                  title={sedangSimpan ? "Menyimpan..." : "Simpan Perubahan"}
                  loading={sedangSimpan}
                  fullWidth
                />
              </form>
            </CardPanel>
          </>
        )}
      </div>
    </KerangkaHalaman>
  );
}
