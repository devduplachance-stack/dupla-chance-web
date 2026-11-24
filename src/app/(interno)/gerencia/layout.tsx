import { RequerPerfil } from "@/components/requer-perfil";
import { PERFIS_GESTAO } from "@/lib/auth/perfis";

/** /gerencia: so Gerente e Admin (o login ja e exigido pelo layout de (interno)). */
export default function LayoutGerencia({ children }: { children: React.ReactNode }) {
  return <RequerPerfil perfis={PERFIS_GESTAO}>{children}</RequerPerfil>;
}
