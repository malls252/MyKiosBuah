// [AI] prompt: "Buat src/lib/email.ts memakai Nodemailer untuk mengirim tautan reset password ke email pengguna via SMTP Gmail/custom SMTP."
import nodemailer from 'nodemailer';

function escapeHtml(teks: string): string {
  return teks
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function konfigurasiEmailTersedia(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

export async function kirimEmailResetPassword(params: {
  keEmail: string;
  namaPenerima: string;
  tautanReset: string;
  kedaluwarsaMenit: number;
}): Promise<void> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || '465');
  const smtpFrom = process.env.SMTP_FROM?.trim() || `MyKiosBuah <${smtpUser}>`;

  if (!smtpUser || !smtpPass) {
    throw new Error(
      'Layanan pengiriman email (SMTP_USER / SMTP_PASS) belum dikonfigurasi di server.'
    );
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const namaAman = escapeHtml(params.namaPenerima);
  const tautanAman = escapeHtml(params.tautanReset);

  const teksBiasa = [
    `Halo ${params.namaPenerima},`,
    '',
    'Kami menerima permintaan untuk mengatur ulang kata sandi akun MyKiosBuah Anda.',
    `Silakan buka tautan berikut (berlaku ${params.kedaluwarsaMenit} menit):`,
    params.tautanReset,
    '',
    'Jika Anda tidak meminta pengaturan ulang kata sandi, abaikan email ini.',
    '',
    'Salam,',
    'MyKiosBuah — Kios Buah Bapak Ali Mansur',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 20px; color: #1b221b; background: #f8faf8; border-radius: 12px; border: 1px solid #dce5dc;">
      <h2 style="margin: 0 0 8px; color: #2e6b3e;">MyKiosBuah</h2>
      <p style="margin: 0 0 16px; font-size: 13px; color: #5a655a;">Kios Buah Bapak Ali Mansur</p>
      <div style="background: #ffffff; padding: 20px; border-radius: 10px; border: 1px solid #e2e6e2;">
        <p style="margin: 0 0 12px; font-size: 14px;">Halo <strong>${namaAman}</strong>,</p>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5;">
          Kami menerima permintaan untuk mengatur ulang kata sandi akun MyKiosBuah Anda. Klik tombol di bawah ini untuk membuat kata sandi baru:
        </p>
        <div style="text-align: center; margin: 22px 0;">
          <a href="${tautanAman}" style="display: inline-block; background: #2e6b3e; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 8px;">
            Atur Ulang Password
          </a>
        </div>
        <p style="margin: 0 0 10px; font-size: 12.5px; color: #5a655a; line-height: 1.5;">
          Tautan ini hanya dapat digunakan <strong>1 kali</strong> dan berlaku selama <strong>${params.kedaluwarsaMenit} menit</strong>.
        </p>
        <p style="margin: 0 0 8px; font-size: 12px; color: #737b73; word-break: break-all;">
          Jika tombol tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:<br/>
          <a href="${tautanAman}" style="color: #2e6b3e;">${tautanAman}</a>
        </p>
        <hr style="border: none; border-top: 1px solid #e5e9e3; margin: 16px 0;" />
        <p style="margin: 0; font-size: 12px; color: #737b73;">
          Jika Anda tidak pernah meminta perubahan kata sandi, silakan abaikan email ini.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: smtpFrom,
    to: params.keEmail,
    subject: 'Atur Ulang Password Akun MyKiosBuah',
    text: teksBiasa,
    html,
  });
}
