// [AI] prompt: "Buat route handler GET /api/laporan khusus Super Admin untuk mengambil laporan penjualan harian dan bulanan."
import { NextRequest } from 'next/server';
import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaQueryLaporan } from '@/modules/laporan/schema';
import { ambilLaporanPenjualan } from '@/modules/laporan/service';

// [AI] prompt: "Handler GET /api/laporan memvalidasi peran Super Admin dan parameter query mode, tanggal, bulan."
export async function GET(request: NextRequest) {
  try {
    await wajibPeran(['Super Admin']);

    const { searchParams } = request.nextUrl;
    const rawMode = searchParams.get('mode') ?? undefined;
    const rawTanggal = searchParams.get('tanggal') ?? undefined;
    const rawBulan = searchParams.get('bulan') ?? undefined;

    const hasilValidasi = skemaQueryLaporan.safeParse({
      mode: rawMode,
      tanggal: rawTanggal || undefined,
      bulan: rawBulan || undefined,
    });

    if (!hasilValidasi.success) {
      const pesan = hasilValidasi.error.issues[0]?.message ?? 'Parameter laporan tidak valid';
      throw new ErrorValidasi(pesan);
    }

    const data = await ambilLaporanPenjualan(hasilValidasi.data);
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
