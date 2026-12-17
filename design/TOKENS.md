# Tokens de design — Dupla Chance

Fonte da verdade visual: `design/dc-v3.html`. Os tokens moram em `src/app/globals.css`:

- `@theme inline` gera os utilitários do Tailwind (`bg-surface-2`, `rounded-md`, `text-corpo`, `shadow-painel`, ...).
- `:root` guarda os valores do tema escuro, que é o padrão.
- `:root[data-theme="light"]` sobrescreve só o que muda no claro. Os acentos da marca e os fixos herdam do `:root`.

**Regra:** não use valor arbitrário (`text-[13px]`, `rounded-[9px]`, `px-[15px]`, `#hex`) quando existir um token.
Se faltar um passo, crie o token aqui e no `globals.css`.

## Cores

| Grupo | Tokens (utilitário `bg-*`, `text-*`, `border-*`) | Tema |
|---|---|---|
| Base (shadcn) | `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring` | mudam |
| Superfícies | `surface-2`, `surface-3`, `surface-4`, `line-soft` | mudam |
| Texto | `text-dim`, `text-faint` | mudam |
| Acentos da marca | `primary` (#f5581e), `orange-deep` (#e8430d), `amber` (#f9a03f), `gold` (#ffc24b), `green`, `live` | iguais nos dois |
| Texto em acento | `amber-ink`, `gold-ink`, `green-ink` (o acento no escuro, um tom mais escuro no claro) | mudam |
| Estados | `ok-*`, `wait-*`, `bad-*`, `info-*` (bg/fg/line/text), `live-bg`, `gold-bg` | mudam |
| Fixos | `on-accent`, `*-hover`, `destructive-deep`, `orange-burnt` (#9c2c07, fundo do banner), `ink-on-white` (#222, texto sobre botão branco) | iguais nos dois |

Hex direto só aparece onde é a cor oficial de outra coisa, como as bandeiras em `components/bandeira.tsx`.
Gradientes também usam tokens, por exemplo `linear-gradient(100deg, var(--orange-deep), var(--primary), var(--amber))`.

## Tipografia

Famílias:

- `font-sans`: Inter, para o texto.
- `font-heading`: Saira Condensed, para títulos, placares e monogramas.

| Utilitário | Tamanho | Uso típico |
|---|---|---|
| `text-micro` | 10px | selos, monograma do escudo da lista, legendas mínimas |
| `text-mini` | 11px | metadados (liga, horário), rótulos de odd |
| `text-xs` | 12px | auxiliares |
| `text-corpo` | 13px | texto corrido das listas e cards |
| `text-sm` | 14px | botões, nomes de time |
| `text-destaque` | 15px | título de card, valor de odd em destaque |
| `text-base` / `text-lg` / `text-xl` | 16 / 18 / 20px | títulos de seção |
| `text-2xl` / `text-3xl` / `text-4xl` | 24 / 30 / 36px | títulos de página, placar |
| `text-display` | 40px | hero |

Os passos da marca (`micro`, `mini`, `corpo`, `destaque`, `display`) mudam só o tamanho e herdam a altura de linha.
Os do Tailwind (`xs` … `4xl`) trazem a altura de linha padrão deles. Para ajustar, use `leading-*`.

## Espaçamento

A grade é de 4px: `1` = 4px, `2` = 8px, `3` = 12px, `4` = 16px, `5` = 20px, `6` = 24px, e assim por diante.
Abaixo de 8px valem os meios-passos de 2px (`0.5` = 2px, `1.5` = 6px) e `px` = 1px.

Padding, margin, gap e space não usam `[Npx]`. A exceção é o que é posição ou tamanho, e não espaçamento:

- `top-[62px]`, `scroll-mt-[72px]` (altura do cabeçalho);
- `h-*` e `w-*` de componentes.

## Raios

| Utilitário | Valor |
|---|---|
| `rounded-xs` | 4px |
| `rounded-sm` | 8px |
| `rounded-md` | 10px |
| `rounded-lg` | 14px (`--radius`, o raio da marca: cards) |
| `rounded-xl` | 20px |
| `rounded-2xl` | 24px |
| `rounded-3xl` | 28px |
| `rounded-4xl` | 32px |
| `rounded-full` | pílulas, avatares, badge de liga |

## Sombras

| Utilitário | Escuro | Claro | Uso |
|---|---|---|---|
| `shadow-botao` | `0 10px 30px #0007` | `0 8px 24px #1b181640` | botão flutuante do bilhete |
| `shadow-painel` | `0 20px 50px #0009` | `0 18px 44px #1b181633` | painéis e popovers (bilhete, busca, detalhe) |
| `shadow-contorno` | `0 0 0 1px #0005` | idem | contorno de 1px (bandeiras) |

## Escudos de time

Os tamanhos ficam em `src/features/jogos/tamanho-escudo.ts` (`TAMANHO_ESCUDO`). O `EscudoTime` recebe `contexto`, nunca uma classe de tamanho.

| Contexto | Tamanho | Faixa | Onde |
|---|---|---|---|
| `lista` | 24px (`size-6`) | 20–24 | linhas da lista de jogos |
| `evento` | 44px (`size-11`) | 40–48 | cabeçalho do detalhe do jogo |
| `cupom` | 20px (`size-5`) | 16–20 | bilhete/cupom |

O escudo é quadrado e fica alinhado ao nome pelo `items-center` do pai.

- **Com o logo carregado:** fundo transparente, sem borda, e a imagem ocupa a caixa (`object-contain`).
- **Sem logo:** fica o brasão gerado (iniciais com cor determinística) no mesmo quadro.

O badge de **liga** (`EscudoLiga`) é outro componente: círculo de 44px com fundo branco, ou preto para as ligas UEFA.
