// [AI] prompt: "Buat route handler POST /api/auth/reset-password untuk memverifikasi token sekali pakai dan menyimpan password baru yang sudah di-hash."
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaResetPassword } from '@/modules/akun/schema';
import { selesaikanResetPassword } from '@/modules/akun/service';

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
