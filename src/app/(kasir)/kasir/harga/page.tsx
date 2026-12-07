// [AI] prompt: "Buat halaman /kasir/harga untuk Kasir melihat daftar harga buah aktif dengan pencarian, filter kategori, dan format rupiah."
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { PageLayout } from "@/components/layout/PageLayout";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TabFilter } from "@/components/ui/TabFilter";
import { CardPanel } from "@/components/ui/CardPanel";
import { Pill } from "@/components/ui/Pill";
import { Button } from "@/components/ui/Button";
import type { BuahAktif } from "@/modules/master/types";
import styles from "./page.module.css";

function formatRupiah(nilai: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(nilai);
}

// [AI] prompt: "Komponen HalamanHargaKasir menampilkan daftar harga buah aktif dengan filter kategori dan pencarian."
export default function HalamanHargaKasir() {
  const [daftarBuah, setDaftarBuah] = useState<BuahAktif[]>([]);
  const [sedangMemuat, setSedangMemuat] = useState(true);
  const [errorMuat, setErrorMuat] = useState<string | null>(null);
  const [reloadKe, setReloadKe] = useState(0);

  const [kataCari, setKataCari] = useState("");
  const [kategoriAktif, setKategoriAktif] = useState("semua");

  useEffect(() => {
    document.title = "Daftar Harga Buah — MyKiosBuah";
    let aktif = true;

    async function muatBuah() {
      try {
        const res = await fetch("/api/buah?aktif=true");
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(json?.error?.pesan || "Gagal memuat daftar harga buah.");
        }
        if (aktif) {
          setDaftarBuah(Array.isArray(json?.data) ? json.data : []);
          setErrorMuat(null);
        }
      } catch (err) {
        if (aktif) {
          setErrorMuat((err as Error).message || "Gagal terhubung ke server.");
        }
      } finally {
        if (aktif) {
          setSedangMemuat(false);
        }
      }
    }

    muatBuah();
    return () => {
      aktif = false;
    };
  }, [reloadKe]);

  const daftarKategori = useMemo(() => {
    const peta = new Map<string, number>();
    for (const buah of daftarBuah) {
      peta.set(buah.namaKategori, (peta.get(buah.namaKategori) || 0) + 1);
    }
    return [
      { id: "semua", label: "Semua", count: daftarBuah.length },
      ...Array.from(peta.entries()).map(([nama, count]) => ({
        id: nama,
        label: nama,
        count,
      })),
    ];
  }, [daftarBuah]);

  const buahTersaring = useMemo(() => {
    const kata = kataCari.trim().toLowerCase();
    return daftarBuah.filter((buah) => {
      const cocokKategori =
        kategoriAktif === "semua" || buah.namaKategori === kategoriAktif;
      if (!cocokKategori) return false;
      if (!kata) return true;
      return (
        buah.namaBuah.toLowerCase().includes(kata) ||
        buah.namaKategori.toLowerCase().includes(kata)
      );
    });
  }, [daftarBuah, kategoriAktif, kataCari]);

  return (
    <PageLayout
      title="Daftar Harga"
      peran="kasir"
      chipKiri={{ baris1: "KIOS", baris2: "Pasuruan" }}
      chipKanan={{ baris1: "SHIFT", baris2: "Aktif" }}
    >
      <div className={styles.wadah}>
        <SectionHeader
          title="Daftar Harga Buah"
          subtitle={`${daftarBuah.length} buah aktif dijual`}
        />

        <div className={styles.barisCari}>
          <input
            type="text"
            className={styles.inputCari}
            placeholder="Cari nama atau kategori buah..."
            value={kataCari}
            onChange={(e) => setKataCari(e.target.value)}
            aria-label="Cari buah"
          />
          <span className={styles.ikonCari} aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
        </div>

        {daftarKategori.length > 1 && (
          <TabFilter
            tabs={daftarKategori}
            activeTab={kategoriAktif}
            onChange={setKategoriAktif}
          />
        )}

        {sedangMemuat ? (
          <CardPanel variant="abu" padding="md">
            <p className={styles.teksStatus}>Memuat daftar harga buah...</p>
          </CardPanel>
        ) : errorMuat ? (
          <CardPanel variant="abu" padding="md" className={styles.kartuError}>
            <p className={styles.teksStatus}>{errorMuat}</p>
            <Button
              title="Coba lagi"
              variant="utama"
              onClick={() => {
                setSedangMemuat(true);
                setErrorMuat(null);
                setReloadKe((n) => n + 1);
              }}
            />
          </CardPanel>
        ) : buahTersaring.length === 0 ? (
          <CardPanel variant="abu" padding="md">
            <p className={styles.teksStatus}>
              Tidak ada buah yang cocok dengan filter pencarian.
            </p>
          </CardPanel>
        ) : (
          <div className={styles.daftarKartu}>
            {buahTersaring.map((buah) => (
              <CardPanel key={buah.idBuah} variant="putih" padding="sm">
                <div className={styles.barisBuah}>
                  <div className={styles.infoKiri}>
                    <span className={styles.namaBuah}>{buah.namaBuah}</span>
                    <div className={styles.kategoriWrap}>
                      <Pill variant="hijau">{buah.namaKategori}</Pill>
                    </div>
                  </div>
                  <div className={styles.hargaKanan}>
                    <span className={styles.nominalHarga}>
                      {formatRupiah(buah.hargaPerKg)}
                    </span>
                    <span className={styles.satuanHarga}>
                      per {buah.simbolSatuan}
                    </span>
                  </div>
                </div>
              </CardPanel>
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
}
