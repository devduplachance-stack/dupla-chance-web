import type { components } from "./schema";

// Atalhos para os tipos gerados do OpenAPI da API .NET (src/lib/api/schema.d.ts).
// Para regenerar: com a API rodando, npx openapi-typescript http://localhost:5080/swagger/v1/swagger.json -o src/lib/api/schema.d.ts
type Schemas = components["schemas"];

export type ApostaRequest = Schemas["ApostaRequest"];
export type ApostaSelecaoRequest = Schemas["ApostaSelecaoRequest"];
export type ApostaResposta = Schemas["ApostaResposta"];
export type ErroOrquestrador = Schemas["ErroOrquestrador"];

export type LiberarCreditoRequest = Schemas["LiberarCreditoRequest"];
export type SaldoResposta = Schemas["SaldoResposta"];
export type LancamentoResposta = Schemas["LancamentoResposta"];
export type ErroCarteira = Schemas["ErroCarteira"];

export type LoginRequest = Schemas["LoginRequest"];
export type TokenResposta = Schemas["TokenResposta"];
export type EsqueciSenhaRequest = Schemas["EsqueciSenhaRequest"];
export type RedefinirSenhaRequest = Schemas["RedefinirSenhaRequest"];
export type MensagemResposta = Schemas["MensagemResposta"];
export type DadosCadastroCliente = Schemas["DadosCadastroCliente"];
export type UsuarioResposta = Schemas["UsuarioResposta"];
export type ErroIdentidade = Schemas["ErroIdentidade"];

export type ClienteResposta = Schemas["ClienteResposta"];
export type BilheteResposta = Schemas["BilheteResposta"];
export type BilheteSelecaoResposta = Schemas["BilheteSelecaoResposta"];
export type CashoutResposta = Schemas["CashoutResposta"];
export type CashoutRequest = Schemas["CashoutRequest"];
export type CashoutExecutadoResposta = Schemas["CashoutExecutadoResposta"];
export type CashoutRecusadoResposta = Schemas["CashoutRecusadoResposta"];
export type CriarGerenteRequest = Schemas["CriarGerenteRequest"];
export type GerenteResposta = Schemas["GerenteResposta"];
export type LiquidarRequest = Schemas["LiquidarRequest"];
export type LiquidacaoResposta = Schemas["LiquidacaoResposta"];
export type PerfilClienteResposta = Schemas["PerfilClienteResposta"];

export type ContaResposta = Schemas["ContaResposta"];
export type BloqueioResposta = Schemas["BloqueioResposta"];
export type MotivoRequest = Schemas["MotivoRequest"];

export type EventoAuditoriaResposta = Schemas["EventoAuditoriaResposta"];
export type QuitacaoResposta = Schemas["QuitacaoResposta"];

export type DoisFatoresIniciadoResposta = Schemas["DoisFatoresIniciadoResposta"];
export type DoisFatoresResposta = Schemas["DoisFatoresResposta"];
export type CodigosRecuperacaoResposta = Schemas["CodigosRecuperacaoResposta"];
export type DoisFatoresStatusResposta = Schemas["DoisFatoresStatusResposta"];
export type DestravarDoisFatoresResposta = Schemas["DestravarDoisFatoresResposta"];

export type FatorOddsResposta = Schemas["FatorOddsResposta"];
export type AlterarFatorOddsRequest = Schemas["AlterarFatorOddsRequest"];

export type RelatorioPrecificacaoResposta = Schemas["RelatorioPrecificacaoResposta"];
export type LinhaRelatorioPrecificacao = Schemas["LinhaRelatorioPrecificacao"];
export type CoberturaModeloGols = Schemas["CoberturaModeloGols"];

export type LimitesPublicosResposta = Schemas["LimitesPublicosResposta"];

export type JogoResponsavelResposta = Schemas["JogoResponsavelResposta"];
export type LimitesPendentesResposta = Schemas["LimitesPendentesResposta"];
export type LimitesJogoRequest = Schemas["LimitesJogoRequest"];
export type AutoexclusaoRequest = Schemas["AutoexclusaoRequest"];
