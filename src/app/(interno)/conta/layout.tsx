import { RequerPerfil } from "@/components/requer-perfil";
import { PERFIS_CLIENTE } from "@/lib/auth/perfis";

/** So Cliente (Gerente/Admin vao para /gerencia). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <RequerPerfil perfis={PERFIS_CLIENTE}>{children}</RequerPerfil>;
}
