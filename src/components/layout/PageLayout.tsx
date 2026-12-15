// [AI] prompt: "Buat PageLayout.tsx sebagai kerangka layout utama perakitan HeaderHalaman, isi konten halaman, NavigasiBawah, dan MenuAkun."
"use client";

import React, { useEffect, useState } from "react";
import { HeaderHalaman, ChipInfo } from "./HeaderHalaman";
import { BottomNavigation } from "./BottomNavigation";
import { MenuAkun } from "./MenuAkun";
import { PeranPengguna } from "./menu";
import styles from "./PageLayout.module.css";

export interface PageLayoutProps {
  title: string;
  chipKiri?: ChipInfo;
  chipKanan?: ChipInfo;
  peran?: PeranPengguna;
  namaPengguna?: string;
  children: React.ReactNode;
  className?: string;
}

// [AI] prompt: "Komponen PageLayout menyatukan header, children, bottom navigation, dan modal sheet menu akun dengan nama pengguna aktual."
export const PageLayout: React.FC<PageLayoutProps> = ({
  title,
  chipKiri,
  chipKanan,
  peran = "pembeli",
  namaPengguna,
  children,
  className = "",
}) => {
  const [isMenuAkunOpen, setIsMenuAkunOpen] = useState(false);
  const [namaDariApi, setNamaDariApi] = useState<string | null>(null);

  useEffect(() => {
    if (namaPengguna) return;
    let aktif = true;
    fetch("/api/akun/profil")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (aktif && json?.data?.nama) {
          setNamaDariApi(String(json.data.nama));
        }
      })
      .catch(() => {
        // Abaikan jika sesi belum tersedia
      });
    return () => {
      aktif = false;
    };
  }, [namaPengguna]);

  const namaTampil = namaPengguna || namaDariApi || "Pengguna Kios";

  return (
    <div className={`${styles.viewport} ${className}`}>
      <HeaderHalaman
        title={title}
        chipKiri={chipKiri}
        chipKanan={chipKanan}
        onProfileClick={() => setIsMenuAkunOpen(true)}
      />

      <main className={styles.content}>{children}</main>

      {!isMenuAkunOpen && (
        <BottomNavigation
          peran={peran}
          onOpenAkun={() => setIsMenuAkunOpen(true)}
        />
      )}

      <MenuAkun
        isOpen={isMenuAkunOpen}
        onClose={() => setIsMenuAkunOpen(false)}
        nama={namaTampil}
        peran={peran.charAt(0).toUpperCase() + peran.slice(1)}
      />
    </div>
  );
};

export const KerangkaHalaman = PageLayout;
