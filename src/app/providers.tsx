"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { BilhetesTempoReal } from "@/features/bilhetes/bilhetes-tempo-real";
import { PrecosTempoReal } from "@/features/jogos/precos-tempo-real";
import { useAuth } from "@/store/auth";
import { useMercadosAbertos } from "@/store/mercados-abertos";

/** Providers de cliente do app: React Query, precos e liquidacoes em tempo real (SSE) e a reidratacao da sessao salva (e dos mercados abertos/fechados na pagina do jogo). */
export function Providers({ children }: { children: React.ReactNode }) {
  // Um QueryClient por montagem do app (nunca compartilhado entre requisições no servidor).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  // O token fica no localStorage; so le depois de montar (ver store/auth.ts).
  useEffect(() => {
    void useAuth.persist.rehydrate();
    void useMercadosAbertos.persist.rehydrate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Um canal SSE de precos para o app inteiro (card, detalhe e bilhete). */}
      <PrecosTempoReal />
      {/* Cliente logado: liquidacoes dos proprios bilhetes e saldo novo, na hora. */}
      <BilhetesTempoReal />
      {children}
    </QueryClientProvider>
  );
}
