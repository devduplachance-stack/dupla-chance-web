import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { CriarGerenteRequest, GerenteResposta, UsuarioResposta } from "@/lib/api/tipos";

export const chaveGerentes = ["identidade", "gerentes"] as const;

/** GET /api/identidade/usuarios/gerentes (so Admin). */
export function useGerentes() {
  return useQuery({
    queryKey: chaveGerentes,
    queryFn: () => api<GerenteResposta[]>("/api/identidade/usuarios/gerentes"),
  });
}

/** POST /api/identidade/usuarios/gerente (so Admin): e-mail + senha temporaria. Depois recarrega a lista. */
export function useCriarGerente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: CriarGerenteRequest) =>
      api<UsuarioResposta>("/api/identidade/usuarios/gerente", { method: "POST", json: req }),
    onSuccess: () => qc.invalidateQueries({ queryKey: chaveGerentes }),
  });
}
