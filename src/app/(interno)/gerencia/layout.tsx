import { RequerPerfil } from "@/components/requer-perfil";
import { NavGerencia } from "@/features/gerencia/nav-gerencia";
import { PERFIS_GESTAO } from "@/lib/auth/perfis";

/** /gerencia e abas (Clientes, Auditoria): so Gerente e Admin. O login ja e exigido por (interno). */
export default function LayoutGerencia({ children }: { children: React.ReactNode }) {
  return (
    <RequerPerfil perfis={PERFIS_GESTAO}>
      <NavGerencia />
      {children}
    </RequerPerfil>
  );
}
