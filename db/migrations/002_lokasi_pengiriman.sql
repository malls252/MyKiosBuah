-- [AI] prompt: "Buat migrasi 002_lokasi_pengiriman.sql untuk menambahkan kolom latitude/longitude pada tabel pengguna serta koordinat tujuan dan posisi live kurir pada tabel pesanan."

ALTER TABLE pengguna
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION NULL,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION NULL;

ALTER TABLE pesanan
  ADD COLUMN IF NOT EXISTS tujuan_lat DOUBLE PRECISION NULL,
  ADD COLUMN IF NOT EXISTS tujuan_lng DOUBLE PRECISION NULL,
  ADD COLUMN IF NOT EXISTS kurir_lat DOUBLE PRECISION NULL,
  ADD COLUMN IF NOT EXISTS kurir_lng DOUBLE PRECISION NULL,
  ADD COLUMN IF NOT EXISTS lokasi_diperbarui_pada TIMESTAMPTZ NULL;
