// [AI] prompt: "Buat route handler POST /api/auth/lupa-password untuk mengirim tautan reset password ke kotak masuk email pengguna."
import { apakahEmailTerkonfigurasi } from '@/lib/email';
import { AppError, ErrorValidasi, ubahErrorKeRespons } from '@/lib/errors';
import { skemaLupaPassword } from '@/modules/akun/schema';
import { kirimTautanResetPassword } from '@/modules/akun/service';

function tentukanBaseUrl(request: Request): string {
  const dariEnv = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (dariEnv) return dariEnv;

  const origin = request.headers.get('origin');
  if (origin) return origin;

  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  if (host) return `${proto}://${host}`;

  return 'http://localhost:3000';
}

export async function POST(request: Request): Promise<Response> {
  try {
    if (!apakahEmailTerkonfigurasi()) {
      throw new AppError(
        'Layanan pengiriman email belum dikonfigurasi oleh pengelola kios (SMTP / Resend)',
        'EMAIL_BELUM_TERKONFIGURASI',
        503
      );
    }

    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaLupaPassword.safeParse(body);

    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message || 'Format email tidak valid'
      );
    }

    const baseUrl = tentukanBaseUrl(request);
    await kirimTautanResetPassword(hasilValidasi.data.email, baseUrl);

    return Response.json(
      {
        data: {
          pesan:
            'Jika email terdaftar dan aktif, tautan atur ulang kata sandi telah dikirim ke kotak masuk email Anda.',
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
