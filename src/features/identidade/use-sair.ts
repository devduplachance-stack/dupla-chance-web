"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/auth";
import { useBilhete } from "@/store/bilhete";

/** Encerra a sessao e limpa o que era do usuario (cache de saldo/bilhetes e bilhete montado). */
export function useSair() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const sair = useAuth((s) => s.sair);

  return () => {
    sair();
    queryClient.clear();
    useBilhete.getState().limpar();
    router.replace("/login");
  };
}
