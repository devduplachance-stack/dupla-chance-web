# features/conta

Saldo do cliente logado (`painel-conta.tsx`). O cliente é o do token (claim `clientId`, ver
`store/auth.ts`); Admin e Gerente não têm carteira.

O cliente só vê o saldo: liberar crédito é ação do gerente, em `/gerencia`
(`features/gerencia`). `GET /api/carteira/{clienteId}/saldo` só existe com a API em Development e
ainda não exige token.
