// [AI] prompt: "Buat route handler GET dan PATCH /api/pesanan/[id]/lokasi untuk membaca lokasi pengantaran live (Pembeli/Admin/Kasir) dan memperbarui posisi GPS kurir (Super Admin/Kasir)."
import { NextRequest } from 'next/server';
import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaUpdateLokasiKurir } from '@/modules/pesanan/schema';
import { ambilLokasiPesanan, perbaruiLokasiKurir } from '@/modules/pesanan/service';

function parseIdPesanan(idParam: string): number {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErrorValidasi('ID pesanan harus berupa bilangan bulat positif');
  }
  return id;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = await wajibPeran(['Pembeli', 'Super Admin', 'Kasir']);
    const { id } = await context.params;
    const idPesanan = parseIdPesanan(id);

    const data = await ambilLokasiPesanan(idPesanan, sesi);
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await wajibPeran(['Super Admin', 'Kasir']);
    const { id } = await context.params;
    const idPesanan = parseIdPesanan(id);

    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaUpdateLokasiKurir.safeParse(body);
    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message ?? 'Koordinat lokasi tidak valid'
      );
    }

    const data = await perbaruiLokasiKurir(
      idPesanan,
      hasilValidasi.data.lat,
      hasilValidasi.data.lng
    );
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
