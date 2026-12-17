"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { useRedefinirSenha } from "./api";
import { BotaoEnviar, Campo, CartaoFormulario, MensagemErro } from "./campos";
import { TAMANHO_MINIMO_SENHA } from "./validacao-cadastro";
import { erroDeLink, errosRedefinicao, MENSAGENS_REDEFINICAO, tokenDaUrl } from "./redefinicao-senha";

const CLASSE_LINK = "font-semibold text-amber-ink hover:underline underline-offset-4";

/** Pagina do link do e-mail: le o ?token= (precisa de Suspense em volta, por causa do useSearchParams). */
export function FormularioRedefinirSenha() {
  const token = tokenDaUrl(useSearchParams());
  return <FormularioNovaSenha token={token} />;
}

/** Nova senha + confirmacao, com o token do link. Link invalido, usado ou vencido: oferece pedir outro. */
export function FormularioNovaSenha({ token }: { token: string | null }) {
  const redefinir = useRedefinirSenha();
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [tentou, setTentou] = useState(false);
  const erros = tentou ? errosRedefinicao(senha, confirmacao) : {};

  if (!token) {
    return (
      <CartaoFormulario titulo="Redefinir senha">
        <MensagemErro>{MENSAGENS_REDEFINICAO.semToken}</MensagemErro>
        <PedirNovoLink />
      </CartaoFormulario>
    );
  }

  if (redefinir.isSuccess) {
    return (
      <CartaoFormulario titulo="Senha redefinida">
        <p role="status" className="text-corpo text-text-dim">
          {MENSAGENS_REDEFINICAO.sucesso}
        </p>
        <p className="mt-4 text-center text-corpo">
          <Link href="/login" className={CLASSE_LINK}>
            Ir para o login
          </Link>
        </p>
      </CartaoFormulario>
    );
  }

  const erroApi = redefinir.error;
  const linkRuim = erroApi instanceof ApiError && erroDeLink(erroApi.codigo);
  // Senha curta recusada pela API: mostra junto do campo (o front ja barra antes; e so a rede de seguranca).
  const erroSenhaApi = erroApi instanceof ApiError && erroApi.codigo === "DadosInvalidos" ? erroApi.message : null;

  return (
    <CartaoFormulario titulo="Criar nova senha">
      <form
        className="space-y-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTentou(true);
          if (Object.keys(errosRedefinicao(senha, confirmacao)).length > 0) return;
          redefinir.mutate({ token, novaSenha: senha });
        }}
      >
        <Campo
          rotulo="Nova senha"
          type="password"
          autoComplete="new-password"
          required
          value={senha}
          erro={erros.novaSenha ?? erroSenhaApi}
          dica={`Ao menos ${TAMANHO_MINIMO_SENHA} caracteres`}
          onChange={(e) => setSenha(e.target.value)}
        />
        <Campo
          rotulo="Confirme a nova senha"
          type="password"
          autoComplete="new-password"
          required
          value={confirmacao}
          erro={erros.confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
        />
        {erroApi && !erroSenhaApi && <MensagemErro>{erroApi.message}</MensagemErro>}
        <BotaoEnviar disabled={redefinir.isPending}>
          {redefinir.isPending ? "Salvando…" : "Salvar nova senha"}
        </BotaoEnviar>
      </form>
      {linkRuim && <PedirNovoLink />}
    </CartaoFormulario>
  );
}

function PedirNovoLink() {
  return (
    <p className="mt-4 text-center text-corpo text-text-dim">
      <Link href="/esqueci-senha" className={CLASSE_LINK}>
        Pedir um novo link
      </Link>
    </p>
  );
}
