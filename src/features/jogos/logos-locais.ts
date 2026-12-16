// Ponto de extensao: PACOTES de logos por liga, como assets locais (public/escudos/<pacote>/<arquivo>). Quando o feed
// nao traz logo do time, o pacote da competicao (sport_key, ex.: "soccer_brazil_campeonato") sobrepoe o brasao gerado.
//
// Para adicionar um pacote: copie as imagens para public/escudos/<pacote>/ e registre aqui o mapa
// "nome do time normalizado" -> arquivo, na competicao. Nome normalizado: minusculas, sem acento, so letras/numeros e
// hifen ("Atlético-MG" -> "atletico-mg"). Sem pacote (o padrao), nada muda: logo do feed ou brasao gerado.

type Pacote = { pasta: string; times: Readonly<Record<string, string>> };

/** Pacotes por competicao (sport_key). Vazio por padrao: nenhum asset de terceiros e embarcado. */
export const PACOTES_LOGOS: Readonly<Record<string, Pacote>> = {};

/** "Atlético-MG" -> "atletico-mg". */
export function nomeNormalizado(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Caminho do logo local do time na competicao, se houver pacote com ele; senao null. */
export function logoLocal(
  nome: string | null,
  competicao: string | null | undefined,
  pacotes: Readonly<Record<string, Pacote>> = PACOTES_LOGOS,
): string | null {
  if (!nome || !competicao) return null;
  const pacote = pacotes[competicao];
  const arquivo = pacote?.times[nomeNormalizado(nome)];
  return pacote && arquivo ? `/escudos/${pacote.pasta}/${arquivo}` : null;
}
