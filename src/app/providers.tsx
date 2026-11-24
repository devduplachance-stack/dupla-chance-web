"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useCliente } from "@/store/cliente";

/** Providers de cliente do app: React Query e a reidratacao do cliente de dev salvo. */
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

  // O cliente de dev fica no localStorage; so le depois de montar (ver store/cliente.ts).
  useEffect(() => {
    void useCliente.persist.rehydrate();
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
