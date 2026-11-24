# features/conta

Saldo do cliente atual e, em dev, liberar crédito (`painel-conta.tsx`).

O cliente atual ainda é o de dev, escolhido no cabeçalho (`store/cliente.ts`), sem autenticação.
Os endpoints usados (`GET /api/carteira/{clienteId}/saldo`, `POST /api/carteira/creditos`) só
existem com a API em Development.
