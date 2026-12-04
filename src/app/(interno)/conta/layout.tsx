import { RequerPerfil } from "@/components/requer-perfil";
import { PERFIS_CLIENTE } from "@/lib/auth/perfis";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

/** So Cliente (Gerente/Admin vao para /gerencia). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <RequerPerfil perfis={PERFIS_CLIENTE}>{children}</RequerPerfil>;
}
