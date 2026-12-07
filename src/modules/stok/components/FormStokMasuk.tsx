// [AI] prompt: "Buat komponen FormStokMasuk.tsx untuk mencatat penerimaan stok masuk baru beserta satu atau lebih batch buah dengan validasi masukan dan estimasi total biaya."
'use client';

import React, { useState } from 'react';
import { Tombol } from '@/components/ui/Button';
import type { BuahAktif } from '@/modules/master/types';
import type { BuatStokMasukInput } from '../types';
import styles from './FormStokMasuk.module.css';

interface BarisFormItem {
  idBuah: string;
  jumlahMasukKg: string;
  hargaBeliPerKg: string;
}

export interface FormStokMasukProps {
  daftarBuahAktif: BuahAktif[];
  memproses: boolean;
  errorServer: string | null;
  onSubmit: (data: BuatStokMasukInput) => Promise<void>;
  onBatal: () => void;
}

function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nominal);
}

// [AI] prompt: "Render formulir multi-item penerimaan stok masuk dengan validasi lokal sebelum memanggil onSubmit."
export const FormStokMasuk: React.FC<FormStokMasukProps> = ({
  daftarBuahAktif,
  memproses,
  errorServer,
  onSubmit,
  onBatal,
}) => {
  const defaultIdBuah =
    daftarBuahAktif.length > 0 ? String(daftarBuahAktif[0].idBuah) : '';

  const [catatan, setCatatan] = useState('');
  const [items, setItems] = useState<BarisFormItem[]>([
    { idBuah: defaultIdBuah, jumlahMasukKg: '', hargaBeliPerKg: '' },
  ]);
  const [errorLokal, setErrorLokal] = useState<string | null>(null);

  const tambahBaris = () => {
    setItems((prev) => [
      ...prev,
      { idBuah: defaultIdBuah, jumlahMasukKg: '', hargaBeliPerKg: '' },
    ]);
  };

  const hapusBaris = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const ubahBaris = (
    index: number,
    field: keyof BarisFormItem,
    nilai: string
  ) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: nilai } : item))
    );
  };

  const estimasiTotalBiaya = items.reduce((acc, item) => {
    const qty = Number(item.jumlahMasukKg);
    const harga = Number(item.hargaBeliPerKg);
    if (
      item.hargaBeliPerKg.trim() !== '' &&
      Number.isFinite(qty) &&
      qty > 0 &&
      Number.isFinite(harga) &&
      harga >= 0
    ) {
      return acc + qty * harga;
    }
    return acc;
  }, 0);

  const tanganiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLokal(null);

    if (items.length === 0) {
      setErrorLokal('Minimal harus ada 1 item buah yang diterima');
      return;
    }

    const itemsPayload: BuatStokMasukInput['items'] = [];

    for (let i = 0; i < items.length; i++) {
      const baris = items[i];
      const idBuah = Number(baris.idBuah);
      const jumlahMasukKg = Number(baris.jumlahMasukKg);

      if (!Number.isInteger(idBuah) || idBuah <= 0) {
        setErrorLokal(`Item #${i + 1}: buah wajib dipilih`);
        return;
      }

      if (!Number.isFinite(jumlahMasukKg) || jumlahMasukKg <= 0) {
        setErrorLokal(`Item #${i + 1}: jumlah masuk harus lebih dari 0 kg`);
        return;
      }

      let hargaBeliPerKg: number | null = null;
      if (baris.hargaBeliPerKg.trim() !== '') {
        const parsedHarga = Number(baris.hargaBeliPerKg);
        if (!Number.isFinite(parsedHarga) || parsedHarga < 0) {
          setErrorLokal(
            `Item #${i + 1}: harga beli per kg tidak boleh bernilai negatif`
          );
          return;
        }
        hargaBeliPerKg = parsedHarga;
      }

      itemsPayload.push({
        idBuah,
        jumlahMasukKg,
        hargaBeliPerKg,
      });
    }

    await onSubmit({
      catatan: catatan.trim() ? catatan.trim() : null,
      items: itemsPayload,
    });
  };

  const pesanError = errorLokal || errorServer;

  return (
    <form className={styles.form} onSubmit={tanganiSubmit}>
      {pesanError && <div className={styles.kotakError}>{pesanError}</div>}

      <div className={styles.daftarItem}>
        {items.map((baris, idx) => (
          <div key={idx} className={styles.kartuItem}>
            <div className={styles.headerItem}>
              <span className={styles.judulItem}>Batch #{idx + 1}</span>
              {items.length > 1 && (
                <button
                  type="button"
                  className={styles.tombolHapus}
                  onClick={() => hapusBaris(idx)}
                  disabled={memproses}
                >
                  Hapus
                </button>
              )}
            </div>

            <div className={styles.grupInput}>
              <label className={styles.label}>Pilih Buah</label>
              <select
                className={styles.select}
                value={baris.idBuah}
                onChange={(e) => ubahBaris(idx, 'idBuah', e.target.value)}
                disabled={memproses}
              >
                {daftarBuahAktif.map((buah) => (
                  <option key={buah.idBuah} value={buah.idBuah}>
                    {buah.namaBuah} ({buah.simbolSatuan})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.barisAngka}>
              <div className={styles.grupInput}>
                <label className={styles.label}>Jumlah Masuk (kg)</label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="cth. 25.5"
                  className={styles.input}
                  value={baris.jumlahMasukKg}
                  onChange={(e) =>
                    ubahBaris(idx, 'jumlahMasukKg', e.target.value)
                  }
                  disabled={memproses}
                  required
                />
              </div>

              <div className={styles.grupInput}>
                <label className={styles.label}>Harga Beli/kg (Rp)</label>
                <input
                  type="number"
                  step="100"
                  min="0"
                  placeholder="Opsional"
                  className={styles.input}
                  value={baris.hargaBeliPerKg}
                  onChange={(e) =>
                    ubahBaris(idx, 'hargaBeliPerKg', e.target.value)
                  }
                  disabled={memproses}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Tombol
        type="button"
        variant="sekunder"
        title="+ Tambah Baris Buah"
        fullWidth
        onClick={tambahBaris}
        disabled={memproses || daftarBuahAktif.length === 0}
      />

      <div className={styles.grupInput}>
        <label className={styles.label} htmlFor="catatan-stok">
          Catatan Pemasok / Penerimaan (Opsional)
        </label>
        <input
          id="catatan-stok"
          type="text"
          maxLength={255}
          placeholder="cth. Kiriman pagi dari petani Batu"
          className={styles.input}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          disabled={memproses}
        />
      </div>

      <div className={styles.ringkasanBiaya}>
        <span>Estimasi Total Biaya Beli</span>
        <span className={styles.nilaiBiaya}>
          {estimasiTotalBiaya > 0 ? formatRupiah(estimasiTotalBiaya) : '-'}
        </span>
      </div>

      <div className={styles.aksi}>
        <Tombol
          type="submit"
          variant="utama"
          title={memproses ? 'Menyimpan...' : 'Simpan Stok Masuk'}
          loading={memproses}
          fullWidth
          disabled={memproses || daftarBuahAktif.length === 0}
        />
        <Tombol
          type="button"
          variant="sekunder"
          title="Batal"
          fullWidth
          onClick={onBatal}
          disabled={memproses}
        />
      </div>
    </form>
  );
};
