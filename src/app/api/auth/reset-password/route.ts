// [AI] prompt: "Perbarui route handler GET/POST /api/auth/reset-password untuk mengecek validitas token tautan email dan memperbarui password baru."
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaResetPassword } from '@/modules/akun/schema';
import { selesaikanResetPassword, verifikasiTokenReset } from '@/modules/akun/service';

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token') || '';
    const valid = await verifikasiTokenReset(token);
    return Response.json({ data: { valid } }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaResetPassword.safeParse(body);

    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message || 'Token atau password baru tidak valid'
      );
    }

    await selesaikanResetPassword(hasilValidasi.data.token, hasilValidasi.data.passwordBaru);

    return Response.json(
      { data: { pesan: 'Password berhasil diperbarui. Silakan masuk dengan password baru.' } },
      { status: 200 }
    );
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
