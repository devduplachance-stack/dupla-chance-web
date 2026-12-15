# Dupla Chance — web

Frontend da plataforma de apostas **Dupla Chance**: **Next.js 16** (App Router, React 19) consumindo a
API .NET do repositório `dupla-chance`. Telas de login e cadastro, jogos e bilhete de aposta, minhas
apostas, conta, segurança (2FA) e o painel do gerente (clientes, crédito, liquidação, bloqueio,
auditoria).

> **Fase de teste**, sem dinheiro real e sem clientes reais, como o backend.

Principais libs: TanStack Query (dados da API), Zustand (sessão e bilhete), zod (validação do que vem
da API), Tailwind CSS 4, `qrcode` (QR do 2FA).

> **Atenção:** o Next 16 tem mudanças incompatíveis com versões anteriores. Antes de mexer em
> rotas, layouts ou dados, consulte a documentação que vem no pacote: `node_modules/next/dist/docs/`
> (ver `AGENTS.md`).

## Pré-requisitos

- **Node.js 20.9 ou mais novo** (exigido pelo Next 16).
- **A API rodando em `http://localhost:5080`**: no repositório `dupla-chance`,
  `dotnet run --project src/DuplaChance.Api` (ver o README de lá). Em Development, a API já libera
  o CORS para `http://localhost:3000`.

## Como rodar

```bash
cp .env.example .env.local   # uma vez
npm install
npm run dev                  # http://localhost:3000
```

- **`.env.local`** precisa de `NEXT_PUBLIC_API_URL` (a URL da API; o `.env.example` traz
  `http://localhost:5080`). A variável é embutida no código no build: mudou o valor, reinicie o
  `npm run dev` ou refaça o `npm run build`.
- **Primeira tela:** `/` redireciona para `/jogos`, que pede login.

**Usuários de dev** (semeados pela API em Development):

- Admin: `admin@duplachance.dev` / `Admin@dev123` (sem 2FA; o 2FA é opcional e se ativa em
  `/seguranca`).
- Gerente: `gerente@duplachance.dev` / `Gerente@dev123`.
- Clientes: cadastre em `/cadastro`. O CPF `529.982.247-25` é válido para teste.

O banco de dev da API é em memória: reiniciar a API apaga cadastros, apostas e o 2FA ativado.

## Deploy (Vercel)

- Variável única: `NEXT_PUBLIC_API_URL`, com a URL pública da API no Cloud Run e sem barra final.
  Configure em Project Settings → Environment Variables; o modelo está em
  [.env.production.example](.env.production.example).
- É embutida no build: trocar a URL exige um novo deploy. A API precisa liberar a URL da Vercel em
  `Frontend__Origens` (veja o `DEPLOY.md` do repo da API).
- Em produção não existem os usuários de dev: o admin inicial vem do ambiente da API
  (`Admin__Email`/`Admin__Senha`), e os clientes se cadastram em `/cadastro` com saldo R$ 0. O gerente/admin libera o crédito.

## Tipos gerados do backend

Os tipos das requisições e respostas vêm do OpenAPI da API, gerados com `openapi-typescript` em
**`src/lib/api/schema.d.ts`**. **Não edite esse arquivo à mão.**

```bash
# com a API rodando
npx openapi-typescript http://localhost:5080/swagger/v1/swagger.json -o src/lib/api/schema.d.ts
```

- **Quando regenerar:** sempre que o backend mudar um DTO ou endpoint (campo novo, renomeado,
  endpoint novo).
- **Como confirmar:** o `npm run typecheck` aponta o que quebrou do lado do front.
- **Atalhos de nome:** `src/lib/api/tipos.ts` dá nomes curtos aos tipos usados
  (`type ContaResposta = Schemas["ContaResposta"]`). Ao usar um tipo novo, acrescente ali.

## Estrutura

```text
src/
  app/                    rotas (App Router)
    login/, cadastro/     públicas
    (interno)/            grupo protegido: o layout exige login (RequerLogin)
      jogos/              lista de jogos + bilhete (qualquer perfil logado; só Cliente aposta)
      minhas-apostas/     só Cliente
      conta/              só Cliente
      seguranca/          2FA, qualquer perfil logado
      gerencia/           só Gerente/Admin (abas Clientes | Auditoria)
        auditoria/
  features/<área>/        telas e lógica por área: api.ts (hooks do React Query), componentes,
                          regras puras (testáveis) e seus *.test.ts
  components/             peças compartilhadas (cabeçalho, guardas de rota)
  store/                  Zustand: auth.ts (sessão), bilhete.ts (bilhete em montagem)
  lib/api/                client.ts (fetch + token), schema.d.ts (gerado), tipos.ts (atalhos)
  lib/auth/               jwt.ts (leitura do token para a UI), perfis.ts (links e rotas por perfil)
  lib/formatos.ts         dinheiro, odds, datas (horário de Brasília), máscara de CPF
```

Convenção: a lógica de cada tela fica em funções puras dentro de `features/` (com teste), e o
componente só a usa. Os testes não renderizam componentes.

## Autenticação

- **Login** (`/login`) em até dois passos:
  1. e-mail e senha;
  2. se a conta tem 2FA, a API responde 401 com o código `DoisFatoresObrigatorio`, e a tela pede o
     código: os 6 dígitos do app autenticador ou um código de recuperação (`XXXXX-XXXXX`).
- **Mensagens de recusa:** e-mail ou senha errados mostram sempre "e-mail ou senha inválidos". Excesso
  de tentativas (429, por usuário no 2FA ou por IP no login) mostra a mensagem da API.
- **Token:** fica no **localStorage** (chave `dupla-chance:auth`), via Zustand. O usuário (perfil,
  e-mail, `clientId`) é lido das claims do JWT **só para a UI**, sem verificar a assinatura: quem
  valida o token é a API, a cada requisição.
- **Requisições:** o `lib/api/client.ts` manda `Authorization: Bearer <token>` em todas. Se a API
  responder 401 a uma requisição com token, a sessão é encerrada. A sessão também cai sozinha quando
  o token expira (60 min).
- **Proteção de rota no cliente:**
  - sem sessão, `(interno)` leva para `/login`;
  - perfil sem permissão vai para a tela inicial do próprio perfil;
  - Isso só esconde telas: **a proteção real é a da API**.

### Perfis e telas

| Perfil | Cabeçalho | Pode |
| --- | --- | --- |
| **Cliente** | Jogos · Minhas apostas · Minha conta · Segurança | apostar (com o `clientId` do token), ver bilhetes, saldo e estado da conta; conta bloqueada desabilita as odds |
| **Gerente** | Gerência · Segurança | listar clientes; liberar crédito; liquidar bilhetes; bloquear, desbloquear e quitar pendência; ver a auditoria |
| **Admin** | Gerência · Segurança | tudo do gerente, mais resetar e destravar o 2FA de um cliente; o 2FA é obrigatório e não pode ser desativado pelo próprio admin |

**Segurança** (todos os perfis): ativar o 2FA (QR e segredo), guardar os 10 códigos de recuperação
(mostrados uma vez só), regenerar os códigos e desativar o 2FA (senha e código).

## Como testar

```bash
npm test             # Vitest (regras puras: store, formatos, regras de cada tela)
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint (config do Next)
npm run build        # build de produção (pega problemas de prerender)
```

Se o `typecheck` reclamar de tipos de rota depois de criar ou mover uma página, rode `npx next typegen`.

> **Windows: rode o Vitest com o drive em `C:` maiúsculo.** Se o terminal estiver em `c:\...`
> (minúsculo, comum no terminal integrado do VS Code), o Vitest carrega o mesmo módulo duas vezes e
> **todas** as suítes falham com `Cannot read properties of undefined (reading 'config')`. Não é o
> código: abra a pasta pelo caminho com `C:` maiúsculo (por exemplo,
> `Set-Location 'C:\Users\...\dupla-chance-web'` no PowerShell) e rode de novo.
