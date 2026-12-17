"use client";

import Link from "next/link";
import { useState } from "react";
import { useEsqueciSenha } from "./api";
import { BotaoEnviar, Campo, CartaoFormulario, MensagemErro } from "./campos";
import { erroEmailPedido, MENSAGEM_PEDIDO_ENVIADO } from "./redefinicao-senha";

const CLASSE_LINK = "font-semibold text-amber-ink hover:underline underline-offset-4";

/**
 * "Esqueci minha senha": pede o e-mail e mostra sempre a mesma confirmacao (a API nao revela se ha conta).
 * O link chega por e-mail e leva a /redefinir-senha?token=...
 */
export function FormularioEsqueciSenha() {
  const pedir = useEsqueciSenha();
  const [email, setEmail] = useState("");
  const [tocado, setTocado] = useState(false);
  const erro = tocado ? erroEmailPedido(email) : null;

  if (pedir.isSuccess) {
    return (
      <CartaoFormulario titulo="Confira seu e-mail">
        <p role="status" className="text-corpo text-text-dim">
          {pedir.data?.mensagem || MENSAGEM_PEDIDO_ENVIADO}
        </p>
        <p className="mt-4 text-center text-corpo text-text-dim">
          <Link href="/login" className={CLASSE_LINK}>
            Voltar para o login
          </Link>
        </p>
      </CartaoFormulario>
    );
  }

  return (
    <CartaoFormulario titulo="Esqueci minha senha">
      <form
        className="space-y-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTocado(true);
          if (erroEmailPedido(email)) return;
          pedir.mutate({ email: email.trim() });
        }}
      >
        <p className="text-corpo text-text-dim">
          Informe o e-mail da sua conta. Enviaremos um link para criar uma nova senha.
        </p>
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          erro={erro}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTocado(true)}
        />
        {pedir.isError && <MensagemErro>{pedir.error.message}</MensagemErro>}
        <BotaoEnviar disabled={pedir.isPending}>{pedir.isPending ? "Enviando…" : "Enviar link"}</BotaoEnviar>
      </form>
      <p className="mt-4 text-center text-corpo text-text-dim">
        Lembrou?{" "}
        <Link href="/login" className={CLASSE_LINK}>
          Entrar
        </Link>
      </p>
    </CartaoFormulario>
  );
}
