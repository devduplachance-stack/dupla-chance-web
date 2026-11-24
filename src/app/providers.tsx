"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/store/auth";

/** Providers de cliente do app: React Query e a reidratacao da sessao salva. */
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
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
