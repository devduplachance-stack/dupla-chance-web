"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Link para LISTAS LONGAS (jogos, ligas): sem o prefetch automatico do App Router ao entrar na tela, que em lista de
 * centenas de itens dispara centenas de ?_rsc= e satura a conexao. Pre-busca so com intencao: hover, foco ou toque.
 * Onde ha poucos links (menu, cabecalho), use o Link normal.
 */
export function LinkLeve({ href, onMouseEnter, onFocus, onTouchStart, ...props }: Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & { href: string }) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onMouseEnter={(e) => {
        prefetch();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        prefetch();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        prefetch();
        onTouchStart?.(e);
      }}
    />
  );
}
