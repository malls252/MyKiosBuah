-- [AI] prompt: "Tambahkan tabel reset_password_token untuk menyimpan hash token reset password sementara (15 menit, sekali pakai)."
CREATE TABLE IF NOT EXISTS reset_password_token (
  id_token SERIAL PRIMARY KEY,
  id_pengguna INT NOT NULL REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  kedaluwarsa_pada TIMESTAMPTZ NOT NULL,
  sudah_dipakai BOOLEAN NOT NULL DEFAULT FALSE,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reset_token_pengguna
  ON reset_password_token (id_pengguna, sudah_dipakai, kedaluwarsa_pada);
