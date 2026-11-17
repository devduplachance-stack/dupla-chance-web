# features/conta

Ainda vazio. Aqui entram saldo, extrato e estado da conta (Ativa / Pendente / Bloqueada).

Hoje a API só expõe o saldo num endpoint de dev (`GET /api/carteira/{clienteId}/saldo`), sem
autenticação; a conta do cliente logado depende da autenticação, que ainda não existe.
