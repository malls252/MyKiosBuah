// [AI] prompt: "Buat route handler POST /api/auth/lupa-password untuk memverifikasi email dan nomor HP terdaftar lalu menerbitkan token reset password sementara."
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaLupaPassword } from '@/modules/akun/schema';
import { mintaTokenResetPassword } from '@/modules/akun/service';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaLupaPassword.safeParse(body);

    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message || 'Email dan nomor HP wajib diisi dengan benar'
      );
    }

    const data = await mintaTokenResetPassword(
      hasilValidasi.data.email,
      hasilValidasi.data.noTelepon
    );

    return Response.json({ data }, { status: 200 });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
