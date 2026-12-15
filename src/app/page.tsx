// [AI] prompt: "Ganti src/app/page.tsx bawaan template Next.js agar otomatis mengarahkan ke /login (dan proxy.ts akan meneruskan pengguna yang sudah login ke beranda perannya)."
import { redirect } from "next/navigation";

export const instant = false;

export default function HalamanUtama() {
  redirect("/login");
}
