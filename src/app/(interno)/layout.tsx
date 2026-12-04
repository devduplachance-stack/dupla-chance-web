import { RequerLogin } from "@/components/requer-login";

// Fora da validacao de "instant navigation" do Next 16 (cacheComponents). As guardas de sessao
// (RequerLogin aqui, RequerPerfil nos layouts de perfil) leem o token do localStorage, que so existe
// no navegador: no servidor elas mostram "Carregando..." no lugar dos filhos, e o validador acusa os
// segmentos de baixo como "dropped". Isso e esperado aqui: a tela protegida so aparece depois de ler
// a sessao no cliente. Cada layout e pagina abaixo de uma guarda repete o opt-out, porque o Next
// valida tambem a navegacao entre irmas (ex.: /gerencia -> /gerencia/auditoria), em que o layout de
// cima ja esta montado. So muda a validacao em dev: prerender, streaming e prefetch seguem iguais.
// Rotas publicas nao passam por aqui e continuam validadas.
export const instant = false;

/** Telas internas (/jogos e as proximas): so com login. */
export default function LayoutInterno({ children }: { children: React.ReactNode }) {
  return <RequerLogin>{children}</RequerLogin>;
}
