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
export type ErroCarteira = Schemas["ErroCarteira"];
