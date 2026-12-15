// [AI] prompt: "Route handler GET dan PATCH /api/akun/profil untuk mengambil dan memperbarui profil pengguna yang sedang login (nama, nomor telepon, alamat) serta menyegarkan cookie sesi."
import { ubahErrorKeRespons, ErrorValidasi } from '@/lib/errors';
import { setCookieSesi, wajibPeran } from '@/lib/auth';
import { buatToken } from '@/lib/jwt';
import { skemaUbahProfil } from '@/modules/akun/schema';
import { ambilProfilPengguna, ubahProfilPengguna } from '@/modules/akun/service';

// [AI] prompt: "Handler GET /api/akun/profil mengembalikan data profil pengguna yang sedang login."
export async function GET(): Promise<Response> {
  try {
    const sesi = await wajibPeran(['Super Admin', 'Kasir', 'Pembeli']);
    const profil = await ambilProfilPengguna(sesi.idPengguna);
    return Response.json({ data: profil });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}

// [AI] prompt: "Handler PATCH /api/akun/profil memvalidasi input profil, memperbarui database, dan memperbarui token sesi."
export async function PATCH(request: Request): Promise<Response> {
  try {
    const sesi = await wajibPeran(['Super Admin', 'Kasir', 'Pembeli']);

    const body = await request.json().catch(() => null);
    const hasilValidasi = skemaUbahProfil.safeParse(body);

    if (!hasilValidasi.success) {
      throw new ErrorValidasi(
        hasilValidasi.error.issues[0]?.message || 'Data profil tidak valid'
      );
    }

    const profilTerbaru = await ubahProfilPengguna(
      sesi.idPengguna,
      hasilValidasi.data
    );

    const tokenBaru = await buatToken({
      idPengguna: profilTerbaru.idPengguna,
      nama: profilTerbaru.nama,
      peran: profilTerbaru.peran,
    });
    await setCookieSesi(tokenBaru);

    return Response.json({ data: profilTerbaru });
  } catch (error) {
    return ubahErrorKeRespons(error);
  }
}
