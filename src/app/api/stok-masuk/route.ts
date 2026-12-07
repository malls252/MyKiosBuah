// [AI] prompt: "Buat route handler GET dan POST /api/stok-masuk untuk melihat riwayat penerimaan stok masuk dan mencatat penerimaan stok masuk baru."

import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaBuatStokMasuk } from '@/modules/stok/schema';
import { catatStokMasuk, getDaftarStokMasuk } from '@/modules/stok/service';

// [AI] prompt: "Handler GET /api/stok-masuk untuk Super Admin dan Kasir; mengembalikan riwayat header penerimaan stok masuk."
export async function GET(): Promise<Response> {
  try {
    await wajibPeran(['Super Admin', 'Kasir']);

    const riwayatMasuk = await getDaftarStokMasuk();
    return Response.json({ data: riwayatMasuk });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

// [AI] prompt: "Handler POST /api/stok-masuk khusus Super Admin untuk mencatat penerimaan stok masuk baru dengan validasi Zod di server."
export async function POST(request: Request): Promise<Response> {
  try {
    const sesi = await wajibPeran(['Super Admin']);

    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaBuatStokMasuk.safeParse(body);

    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message || 'Data stok masuk tidak valid'
      );
    }

    const stokBaru = await catatStokMasuk(sesi.idPengguna, hasilValidasi.data);
    return Response.json({ data: stokBaru }, { status: 201 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
