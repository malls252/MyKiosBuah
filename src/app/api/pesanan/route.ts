// [AI] prompt: "Buat route handler src/app/api/pesanan/route.ts untuk GET daftar pesanan (Pembeli/Super Admin/Kasir) dan POST buat pesanan baru (Pembeli) dengan validasi Zod dan wajibPeran."
import { NextRequest } from 'next/server';
import { wajibPeran } from '@/lib/auth';
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaBuatPesanan } from '@/modules/pesanan/schema';
import { buatPesanan, daftarPesanan } from '@/modules/pesanan/service';
import type { StatusPesanan } from '@/modules/pesanan/types';

const STATUS_VALID: StatusPesanan[] = ['Sedang Disiapkan', 'Sedang Diantar', 'Selesai'];

// [AI] prompt: "Handler GET /api/pesanan mendukung filter query status, cari, dan halaman."
export async function GET(request: NextRequest) {
  try {
    const sesi = await wajibPeran(['Pembeli', 'Super Admin', 'Kasir']);
    const { searchParams } = request.nextUrl;

    const statusParam = searchParams.get('status');
    let status: StatusPesanan | undefined;
    if (statusParam && statusParam !== 'Semua') {
      if (!STATUS_VALID.includes(statusParam as StatusPesanan)) {
        throw new ErrorValidasi('Parameter status pesanan tidak valid');
      }
      status = statusParam as StatusPesanan;
    }

    const cariRaw = searchParams.get('cari');
    const cari = cariRaw ? cariRaw.trim().slice(0, 100) : undefined;
    const halamanRaw = searchParams.get('halaman');
    const halaman = halamanRaw ? Number(halamanRaw) : 1;
    if (!Number.isInteger(halaman) || halaman < 1 || halaman > 10000) {
      throw new ErrorValidasi('Parameter halaman harus berupa bilangan bulat positif');
    }

    const data = await daftarPesanan(sesi, { status, cari, halaman });
    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

// [AI] prompt: "Handler POST /api/pesanan khusus peran Pembeli untuk membuat pesanan online baru."
export async function POST(request: NextRequest) {
  try {
    const sesi = await wajibPeran(['Pembeli']);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ErrorValidasi('Format JSON permintaan tidak valid');
    }

    const hasilValidasi = skemaBuatPesanan.safeParse(body);
    if (!hasilValidasi.success) {
      const pesan = hasilValidasi.error.issues[0]?.message ?? 'Data pesanan tidak valid';
      throw new ErrorValidasi(pesan);
    }

    const pesanan = await buatPesanan(sesi.idPengguna, hasilValidasi.data);
    return Response.json({ data: pesanan }, { status: 201 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
