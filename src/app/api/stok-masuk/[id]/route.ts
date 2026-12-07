// [AI] prompt: "Buat route handler GET /api/stok-masuk/[id] untuk mengambil detail satu penerimaan stok masuk beserta daftar batch-nya."

import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { getDetailStokMasuk } from '@/modules/stok/service';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await wajibPeran(['Super Admin', 'Kasir']);

    const { id } = await context.params;
    const idStokMasuk = Number(id);
    if (!Number.isInteger(idStokMasuk) || idStokMasuk <= 0) {
      throw new ErrorValidasi('ID penerimaan stok tidak valid');
    }

    const detail = await getDetailStokMasuk(idStokMasuk);
    return Response.json({ data: detail });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
