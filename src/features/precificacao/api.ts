import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { RelatorioPrecificacaoResposta } from "@/lib/api/tipos";

/** GET /api/backoffice/precificacao/relatorio (so gestao): hold teorico x GGR e CLV nos ultimos `dias`. */
export function useRelatorioPrecificacao(dias: number, agora = new Date()) {
  const ate = new Date(Math.ceil(agora.getTime() / 3_600_000) * 3_600_000); // hora cheia: chave estavel
  const de = new Date(ate.getTime() - dias * 86_400_000);
  return useQuery({
    queryKey: ["backoffice", "precificacao", dias, ate.toISOString()],
    queryFn: () =>
      api<RelatorioPrecificacaoResposta>(
        `/api/backoffice/precificacao/relatorio?de=${encodeURIComponent(de.toISOString())}&ate=${encodeURIComponent(ate.toISOString())}`,
      ),
  });
}
