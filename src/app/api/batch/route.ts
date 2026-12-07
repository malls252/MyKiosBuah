// [AI] prompt: "Buat route handler GET /api/batch untuk mengambil ringkasan sisa stok per buah dan daftar batch_stok sesuai urutan FIFO."

import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import type { StatusBatch } from '@/modules/fifo/types';
import {
  getDaftarBatchStok,
  getRingkasanStokBuah,
} from '@/modules/stok/service';

// [AI] prompt: "Handler GET /api/batch untuk Super Admin dan Kasir dengan filter opsional ?idBuah= dan ?status=Tersedia|Habis."
export async function GET(request: Request): Promise<Response> {
  try {
    await wajibPeran(['Super Admin', 'Kasir']);

    const { searchParams } = new URL(request.url);
    const idBuahParam = searchParams.get('idBuah');
    const statusParam = searchParams.get('status');

    let idBuah: number | undefined;
    if (idBuahParam !== null && idBuahParam !== '') {
      const parsed = Number(idBuahParam);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new ErrorValidasi('Parameter idBuah tidak valid');
      }
      idBuah = parsed;
    }

    let statusBatch: StatusBatch | undefined;
    if (statusParam === 'Tersedia' || statusParam === 'Habis') {
      statusBatch = statusParam;
    } else if (
      statusParam !== null &&
      statusParam !== '' &&
      statusParam !== 'semua'
    ) {
      throw new ErrorValidasi('Parameter status batch harus Tersedia atau Habis');
    }

    const [ringkasan, daftarBatch] = await Promise.all([
      getRingkasanStokBuah(),
      getDaftarBatchStok({ idBuah, statusBatch }),
    ]);

    return Response.json({
      data: {
        ringkasan,
        daftarBatch,
      },
    });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
