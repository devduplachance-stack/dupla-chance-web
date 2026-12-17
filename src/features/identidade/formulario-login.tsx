"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { rotaInicial } from "@/lib/auth/perfis";
import { useAuth } from "@/store/auth";
import { useEntrar } from "./api";
import { BotaoEnviar, Campo, CartaoFormulario, MensagemErro } from "./campos";
import { codigoLoginValido, DICA_CODIGO_LOGIN, filtrarDigitacaoCodigo } from "./dois-fatores";
import { proximoSeguro } from "./proximo";

type Etapa = { tipo: "senha" } | { tipo: "codigo"; aviso: string; erro: string | null };

/**
 * Login em ate dois passos: e-mail + senha; se a conta tem 2FA, a API responde que falta o codigo
 * e o formulario pede os 6 digitos do app autenticador, reenviando e-mail + senha + codigo.
 */
export function FormularioLogin() {
  const router = useRouter();
  const entrar = useEntrar();
  // Perfil de quem esta logado (null sem sessao): define para onde ir.
  const perfil = useAuth((s) => (s.hidratado ? (s.usuario?.perfil ?? null) : null));
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "senha" });

  // Ja logado (ou acabou de entrar): volta para o ?next= (ex.: "Entrar para apostar" na vitrine);
  // sem next, Cliente vai para os jogos e Gerente/Admin para a gerencia (o 2FA e opcional: ninguem e
  // levado a /seguranca). O next e lido do location aqui (efeito, so no navegador) para a pagina nao
  // precisar de Suspense em volta do useSearchParams.
  useEffect(() => {
    if (!perfil) return;
    const next = proximoSeguro(new URLSearchParams(window.location.search).get("next"));
    router.replace(next ?? rotaInicial(perfil));
  }, [perfil, router]);

  function enviar(comCodigo: boolean) {
    entrar.mutate(
      { login, senha, codigo: comCodigo ? codigo : undefined },
      {
        onSuccess: (r) => {
          if (r.tipo !== "pedir-codigo") return;
          // 1o passo: a senha estava certa e falta o codigo. 2o passo: o codigo foi recusado.
          setEtapa((e) =>
            e.tipo === "senha"
              ? { tipo: "codigo", aviso: r.mensagem, erro: null }
              : { tipo: "codigo", aviso: e.aviso, erro: r.mensagem },
          );
          setCodigo("");
        },
      },
    );
  }

  function voltar() {
    entrar.reset();
    setCodigo("");
    setEtapa({ tipo: "senha" });
  }

  if (etapa.tipo === "codigo") {
    const valido = codigoLoginValido(codigo);
    return (
      <CartaoFormulario titulo="Verificação em duas etapas">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (valido) enviar(true);
          }}
        >
          <p className="text-corpo text-text-dim">
            {etapa.aviso}. Abra o app autenticador da conta <span className="text-foreground">{login.trim()}</span>.
          </p>
          <Campo
            rotulo="Código"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            required
            maxLength={13}
            placeholder="000000"
            value={codigo}
            onChange={(e) => setCodigo(filtrarDigitacaoCodigo(e.target.value))}
            aria-invalid={codigo !== "" && !valido}
            aria-describedby="dica-codigo"
          />
          <p id="dica-codigo" className="text-mini text-text-faint">
            {DICA_CODIGO_LOGIN}
          </p>
          {etapa.erro && <MensagemErro>{etapa.erro}</MensagemErro>}
          {entrar.isError && <MensagemErro>{entrar.error.message}</MensagemErro>}
          <BotaoEnviar disabled={!valido || entrar.isPending}>{entrar.isPending ? "Verificando…" : "Verificar"}</BotaoEnviar>
        </form>
        <button type="button" onClick={voltar} className="mt-4 w-full text-center text-corpo font-semibold text-text-dim hover:text-foreground">
          Voltar
        </button>
      </CartaoFormulario>
    );
  }

  return (
    <CartaoFormulario titulo="Entrar">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          enviar(false);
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
        <p className="text-right text-xs">
          <Link href="/esqueci-senha" className="font-semibold text-text-dim hover:text-foreground hover:underline underline-offset-4">
            Esqueci minha senha
          </Link>
        </p>
        {entrar.isError && <MensagemErro>{entrar.error.message}</MensagemErro>}
        <BotaoEnviar disabled={entrar.isPending}>{entrar.isPending ? "Entrando…" : "Entrar"}</BotaoEnviar>
      </form>
      <p className="mt-4 text-center text-corpo text-text-dim">
        Não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-amber-ink hover:underline underline-offset-4">
          Cadastre-se
        </Link>
      </p>
    </CartaoFormulario>
  );
}
