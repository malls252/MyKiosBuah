// [AI] prompt: "Buat helper src/lib/email.ts untuk mengirim email tautan reset password menggunakan SMTP nodemailer atau Resend API."
import nodemailer from 'nodemailer';
import { AppError } from './errors';

function escapeHtml(teks: string): string {
  return teks
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function apakahEmailTerkonfigurasi(): boolean {
  const adaSmtp = Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
  const adaResend = Boolean(process.env.RESEND_API_KEY?.trim());
  return adaSmtp || adaResend;
}

export async function kirimEmailResetPassword(params: {
  ke: string;
  nama: string;
  tautanReset: string;
  kedaluwarsaMenit?: number;
}): Promise<void> {
  if (!apakahEmailTerkonfigurasi()) {
    throw new AppError(
      'Layanan pengiriman email belum dikonfigurasi oleh admin kios (SMTP / Resend)',
      'EMAIL_BELUM_TERKONFIGURASI',
      503
    );
  }

  const kedaluwarsaMenit = params.kedaluwarsaMenit ?? 15;
  const subjek = 'Atur Ulang Kata Sandi — MyKiosBuah';
  const namaAman = escapeHtml(params.nama);
  const tautanAman = escapeHtml(params.tautanReset);

  const teks = [
    `Halo ${params.nama},`,
    '',
    'Kami menerima permintaan untuk mengatur ulang kata sandi akun MyKiosBuah Anda.',
    'Silakan buka tautan berikut untuk membuat kata sandi baru (berlaku ' +
      `${kedaluwarsaMenit} menit):`,
    params.tautanReset,
    '',
    'Jika Anda tidak meminta pengaturan ulang kata sandi, abaikan email ini.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1b221b; line-height: 1.6;">
      <div style="background: #2e6b3e; color: #ffffff; padding: 18px 24px; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">MyKiosBuah — Atur Ulang Kata Sandi</h2>
      </div>
      <div style="border: 1px solid #d8dfd8; border-top: none; padding: 24px; border-radius: 0 0 12px 12px; background: #ffffff;">
        <p style="margin-top: 0;">Halo <strong>${namaAman}</strong>,</p>
        <p>Kami menerima permintaan untuk mengatur ulang kata sandi akun MyKiosBuah Anda. Klik tombol di bawah ini untuk membuat kata sandi baru:</p>
        <p style="text-align: center; margin: 24px 0;">
          <a href="${tautanAman}" style="display: inline-block; background: #2e6b3e; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px;">
            Atur Ulang Password
          </a>
        </p>
        <p style="font-size: 13px; color: #5a655a;">
          Tautan ini hanya berlaku selama <strong>${kedaluwarsaMenit} menit</strong> dan hanya dapat digunakan satu kali.
        </p>
        <p style="font-size: 12px; color: #737b73; word-break: break-all;">
          Jika tombol tidak berfungsi, salin dan buka tautan berikut di browser Anda:<br/>
          <a href="${tautanAman}" style="color: #2e6b3e;">${tautanAman}</a>
        </p>
        <hr style="border: none; border-top: 1px solid #e5e9e3; margin: 18px 0;" />
        <p style="font-size: 12px; color: #737b73; margin-bottom: 0;">
          Jika Anda tidak pernah meminta perubahan kata sandi, silakan abaikan email ini.
        </p>
      </div>
    </div>
  `.trim();

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const pengirim =
    process.env.EMAIL_FROM?.trim() ||
    (smtpUser ? `MyKiosBuah <${smtpUser}>` : 'MyKiosBuah <onboarding@resend.dev>');

  // Prioritaskan SMTP (misal Gmail App Password) agar bisa mengirim ke semua alamat email pembeli tanpa domain kustom.
  if (smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    try {
      await transporter.sendMail({
        from: pengirim,
        to: params.ke,
        subject: subjek,
        text: teks,
        html,
      });
      return;
    } catch (err) {
      console.error('[Email SMTP] Gagal mengirim email:', err);
      throw new AppError(
        'Gagal mengirim email melalui SMTP. Periksa konfigurasi SMTP_USER dan SMTP_PASS.',
        'GAGAL_KIRIM_EMAIL',
        502
      );
    }
  }

  if (resendKey) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: pengirim,
        to: [params.ke],
        subject: subjek,
        html,
        text: teks,
      }),
    });

    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      console.error('[Email Resend] Gagal mengirim email:', resp.status, detail);
      throw new AppError(
        'Gagal mengirim email reset password. Silakan coba beberapa saat lagi.',
        'GAGAL_KIRIM_EMAIL',
        502
      );
    }
  }
}
