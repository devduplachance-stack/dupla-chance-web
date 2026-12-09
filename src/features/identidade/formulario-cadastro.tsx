"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DadosCadastroCliente } from "@/lib/api/tipos";
import { useCadastrar } from "./api";
import { BotaoEnviar, Campo, CartaoFormulario, MensagemErro } from "./campos";

const vazio: DadosCadastroCliente = {
  nome: "",
  login: "",
  senha: "",
  cpf: "",
  dataNascimento: "",
  chavePix: "",
  aceiteRegulamento: false,
};

/** Cadastro de cliente. As regras (CPF, maioridade, unicidade) sao do backend; aqui so o basico do HTML. */
export function FormularioCadastro() {
  const router = useRouter();
  const cadastrar = useCadastrar();
  const [dados, setDados] = useState(vazio);

  const campo = <K extends keyof DadosCadastroCliente>(k: K, v: DadosCadastroCliente[K]) =>
    setDados((d) => ({ ...d, [k]: v }));

  return (
    <CartaoFormulario titulo="Criar conta">
      <form
        className="space-y-[13px]"
        onSubmit={(e) => {
          e.preventDefault();
          cadastrar.mutate(
            { ...dados, login: dados.login.trim(), nome: dados.nome.trim() },
            { onSuccess: () => router.push("/login") },
          );
        }}
      >
        <Campo rotulo="Nome completo" autoComplete="name" required value={dados.nome} onChange={(e) => campo("nome", e.target.value)} />
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          required
          value={dados.login}
          onChange={(e) => campo("login", e.target.value)}
        />
        <Campo
          rotulo="Senha (mínimo 8 caracteres)"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={dados.senha}
          onChange={(e) => campo("senha", e.target.value)}
        />
        <Campo
          rotulo="CPF"
          inputMode="numeric"
          placeholder="000.000.000-00"
          required
          value={dados.cpf}
          onChange={(e) => campo("cpf", e.target.value)}
        />
        <Campo
          rotulo="Data de nascimento"
          type="date"
          required
          value={dados.dataNascimento}
          onChange={(e) => campo("dataNascimento", e.target.value)}
        />
        <Campo rotulo="Chave Pix" required value={dados.chavePix} onChange={(e) => campo("chavePix", e.target.value)} />
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-text-dim">
          <input
            type="checkbox"
            required
            checked={dados.aceiteRegulamento}
            onChange={(e) => campo("aceiteRegulamento", e.target.checked)}
            className="mt-px size-5 shrink-0 accent-primary"
          />
          <span>Li e aceito o regulamento. Declaro ter 18 anos ou mais.</span>
        </label>
        {cadastrar.isError && <MensagemErro>{cadastrar.error.message}</MensagemErro>}
        <BotaoEnviar disabled={cadastrar.isPending}>{cadastrar.isPending ? "Cadastrando…" : "Cadastrar"}</BotaoEnviar>
      </form>
      <p className="mt-4 text-center text-[13px] text-text-dim">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-amber-ink hover:underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </CartaoFormulario>
  );
}
