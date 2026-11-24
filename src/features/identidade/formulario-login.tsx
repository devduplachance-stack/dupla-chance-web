"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { rotaInicial } from "@/lib/auth/perfis";
import { useAuth } from "@/store/auth";
import { useEntrar } from "./api";
import { BotaoEnviar, Campo, CartaoFormulario, MensagemErro } from "./campos";

export function FormularioLogin() {
  const router = useRouter();
  const entrar = useEntrar();
  // Perfil de quem esta logado (null sem sessao): define para onde ir.
  const perfil = useAuth((s) => (s.hidratado ? (s.usuario?.perfil ?? null) : null));
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");

  // Ja logado (ou acabou de entrar): Cliente vai para os jogos, Gerente/Admin para a gerencia.
  useEffect(() => {
    if (perfil) router.replace(rotaInicial(perfil));
  }, [perfil, router]);

  return (
    <CartaoFormulario titulo="Entrar">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          entrar.mutate({ login: login.trim(), senha });
        }}
      >
        <Campo rotulo="E-mail" type="email" autoComplete="username" required value={login} onChange={(e) => setLogin(e.target.value)} />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {entrar.isError && <MensagemErro>{entrar.error.message}</MensagemErro>}
        <BotaoEnviar disabled={entrar.isPending}>{entrar.isPending ? "Entrando…" : "Entrar"}</BotaoEnviar>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Não tem conta?{" "}
        <Link href="/cadastro" className="text-foreground underline underline-offset-4">
          Cadastre-se
        </Link>
      </p>
    </CartaoFormulario>
  );
}
