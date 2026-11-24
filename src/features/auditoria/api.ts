import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { EventoAuditoriaResposta } from "@/lib/api/tipos";
import { montarConsultaAuditoria, type FiltroAuditoria } from "./apresentacao";

export const chaveAuditoria = (filtro: FiltroAuditoria) => ["auditoria", filtro] as const;

/** GET /api/auditoria (Gerente/Admin), do mais recente ao mais antigo (ordem do backend). */
export function useAuditoria(filtro: FiltroAuditoria) {
  return useQuery({
    queryKey: chaveAuditoria(filtro),
    queryFn: () => api<EventoAuditoriaResposta[]>(`/api/auditoria?${montarConsultaAuditoria(filtro)}`),
    // Trocar o filtro mantem a tabela anterior ate a nova chegar (sem piscar "Carregando…").
    placeholderData: keepPreviousData,
    // A trilha muda com as acoes de qualquer gerente: sempre busca de novo ao abrir a aba.
    staleTime: 0,
  });
}
