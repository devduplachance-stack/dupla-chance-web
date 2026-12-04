# features/conta

Dados da conta e saldo do cliente logado (`api.ts`). O saldo aparece na barra do topo
(`components/usuario-logado.tsx`) e em `/conta`. O cliente é o do token (claim `clientId`, ver
`store/auth.ts`); Admin e Gerente não têm carteira.

O cliente só vê o saldo: liberar crédito é ação do gerente, em `/gerencia`
(`features/gerencia`). `GET /api/carteira/{clienteId}/saldo` só existe com a API em Development e
ainda não exige token.
