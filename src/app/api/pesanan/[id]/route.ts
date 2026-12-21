// [AI] prompt: "Buat route handler src/app/api/pesanan/[id]/route.ts untuk GET detail pesanan, PATCH ubah status pesanan (Super Admin/Kasir), dan DELETE batalkan pesanan (Pembeli/Super Admin)."
import { NextRequest } from 'next/server';
import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaUbahStatusPesanan } from '@/modules/pesanan/schema';
import {
  batalkanPesanan,
  detailPesanan,
  ubahStatusPesanan,
} from '@/modules/pesanan/service';

// [AI] prompt: "Fungsi pembantu parseIdPesanan memvalidasi parameter id sebagai bilangan bulat positif."
function parseIdPesanan(idParam: string): number {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErrorValidasi('ID pesanan harus berupa bilangan bulat positif');
  }
  return id;
}

// [AI] prompt: "Handler GET /api/pesanan/[id] untuk melihat detail satu pesanan."
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = await wajibPeran(['Pembeli', 'Super Admin', 'Kasir']);
    const { id } = await context.params;
    const idPesanan = parseIdPesanan(id);

    const data = await detailPesanan(idPesanan, sesi);
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

// [AI] prompt: "Handler PATCH /api/pesanan/[id] khusus Super Admin dan Kasir untuk memperbarui status pesanan."
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await wajibPeran(['Super Admin', 'Kasir']);
    const { id } = await context.params;
    const idPesanan = parseIdPesanan(id);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ErrorValidasi('Format JSON permintaan tidak valid');
    }

    const hasilValidasi = skemaUbahStatusPesanan.safeParse(body);
    if (!hasilValidasi.success) {
      const pesan = hasilValidasi.error.issues[0]?.message ?? 'Status pesanan tidak valid';
      throw new ErrorValidasi(pesan);
    }

    const data = await ubahStatusPesanan(idPesanan, hasilValidasi.data.statusPesanan, {
      lat: hasilValidasi.data.kurirLat,
      lng: hasilValidasi.data.kurirLng,
    });
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

// [AI] prompt: "Handler DELETE /api/pesanan/[id] untuk membatalkan pesanan yang masih Sedang Disiapkan."
export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = await wajibPeran(['Pembeli', 'Super Admin']);
    const { id } = await context.params;
    const idPesanan = parseIdPesanan(id);

    const data = await batalkanPesanan(idPesanan, sesi);
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
