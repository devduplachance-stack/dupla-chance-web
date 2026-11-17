import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api/client";

// GET /api/ingestao/precos devolve um objeto anonimo no backend, entao o OpenAPI nao traz o
// formato da resposta. O zod valida e tipa aqui ate o endpoint declarar o tipo (Produces<T>).
const selecaoSchema = z.object({
  selecao: z.string(),
  rotulo: z.string(),
  odd: z.number().nullable(),
  estado: z.string().nullable(),
  versao: z.number().nullable(),
});

const mercadoSchema = z.object({
  mercado: z.string(),
  nome: z.string(),
  aberto: z.boolean(),
  selecoes: z.array(selecaoSchema),
});

const jogoSchema = z.object({
  jogo: z.string(),
  mandante: z.string(),
  visitante: z.string(),
  inicio: z.string(),
  status: z.string(),
  mercados: z.array(mercadoSchema),
});

export const priceBookSchema = z.array(jogoSchema);

export type Jogo = z.infer<typeof jogoSchema>;
export type Mercado = z.infer<typeof mercadoSchema>;
export type Selecao = z.infer<typeof selecaoSchema>;

export async function buscarJogos(): Promise<Jogo[]> {
  return priceBookSchema.parse(await api<unknown>("/api/ingestao/precos"));
}

export function useJogos() {
  return useQuery({
    queryKey: ["ingestao", "precos"],
    queryFn: buscarJogos,
  });
}
