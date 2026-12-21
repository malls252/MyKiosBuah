// [AI] prompt: "Perbarui route handler POST /api/auth/lupa-password untuk mengirim tautan reset password ke email pengguna tanpa menampilkan token di respons."
import { ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaLupaPassword } from '@/modules/akun/schema';
import { kirimTautanResetPassword } from '@/modules/akun/service';

function tentukanBaseUrl(request: Request): string {
  const dariEnv = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (dariEnv) return dariEnv;

  const url = new URL(request.url);
  return url.origin;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaLupaPassword.safeParse(body);

    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message || 'Alamat email tidak valid'
      );
    }

    await kirimTautanResetPassword(hasilValidasi.data.email, tentukanBaseUrl(request));

    return Response.json(
      {
        data: {
          pesan:
            'Jika email tersebut terdaftar, tautan untuk mengatur ulang password telah dikirim ke kotak masuk email Anda.',
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
