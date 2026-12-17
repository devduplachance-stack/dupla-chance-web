"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useSyncExternalStore } from "react";
import { ApiError } from "@/lib/api/client";
import type { CampoCadastro } from "@/lib/api/erros";
import { useCadastrar } from "./api";
import { BotaoEnviar, Campo, CartaoFormulario, MensagemCampo, MensagemErro } from "./campos";
import {
  CAMPOS_CADASTRO,
  cepCompleto,
  erroDoCampo,
  hojeIso,
  limitesDataNascimento,
  mascararCelularDigitando,
  mascararCepDigitando,
  mascararCpfDigitando,
  prepararEnvio,
  somenteDigitos,
  UFS,
  type DadosFormularioCadastro,
  type EnderecoFormulario,
  type ErrosCadastro,
} from "./validacao-cadastro";
import { buscarCep, preencherComCep } from "./via-cep";

/** Data do dia nao muda por evento: sem assinatura (le de novo a cada render no cliente). */
const semAssinatura = () => () => {};

const vazio: DadosFormularioCadastro = {
  nome: "",
  login: "",
  senha: "",
  cpf: "",
  dataNascimento: "",
  chavePix: "",
  aceiteRegulamento: false,
  celular: "",
  endereco: { cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "" },
};

type CampoTexto = Exclude<CampoCadastro, "aceiteRegulamento">;

/** Valor de um campo (endereco.* fica dentro de "endereco"). */
function valorDe(d: DadosFormularioCadastro, c: CampoTexto): string {
  return c.startsWith("endereco.") ? d.endereco[c.slice(9) as keyof EnderecoFormulario] : (d[c as keyof DadosFormularioCadastro] as string);
}

function comValor(d: DadosFormularioCadastro, c: CampoTexto, v: string): DadosFormularioCadastro {
  return c.startsWith("endereco.") ? { ...d, endereco: { ...d.endereco, [c.slice(9)]: v } } : { ...d, [c]: v };
}

/**
 * Cadastro de cliente. Valida campo a campo no cliente (ao sair do campo e ao enviar) e mostra a mensagem junto do
 * campo; com erro, nao envia. CEP completo busca o endereco no ViaCEP e preenche rua, bairro, cidade e estado. A API
 * valida de novo: a recusa dela (CPF em uso, e-mail em uso...) tambem aparece no campo certo quando da para saber qual,
 * senao em cima do botao. Nunca o status ou texto tecnico.
 */
export function FormularioCadastro() {
  const router = useRouter();
  const cadastrar = useCadastrar();
  const [dados, setDados] = useState(vazio);
  const [erros, setErros] = useState<ErrosCadastro>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [buscandoCep, setBuscandoCep] = useState(false);
  // "Hoje" so no navegador: no prerender (servidor) e null, sem new Date() no render (o Next acusa valor instavel).
  const hojeTela = useSyncExternalStore(semAssinatura, hojeIso, () => null);
  const hoje = () => hojeTela ?? hojeIso();
  const limites = hojeTela ? limitesDataNascimento(hojeTela) : null;
  const form = useRef<HTMLFormElement>(null);
  const cepBuscado = useRef<string | null>(null);
  const buscaCep = useRef<AbortController | null>(null);
  const idEstado = useId();

  const validar = (c: CampoCadastro, d: DadosFormularioCadastro) =>
    setErros((e) => ({ ...e, [c]: erroDoCampo(c, d, hoje()) ?? undefined }));

  const focar = (c: CampoCadastro) => form.current?.querySelector<HTMLElement>(`[name="${c}"]`)?.focus();

  const mudar = (c: CampoTexto, v: string) => {
    const novo = comValor(dados, c, v);
    setDados(novo);
    setErroGeral(null);
    // Campo que ja mostra erro: revalida enquanto digita (o erro some assim que corrigir).
    if (erros[c]) validar(c, novo);
    return novo;
  };

  /** CEP completo e diferente do ultimo buscado: busca no ViaCEP e preenche (a resposta velha e descartada). */
  const aoMudarCep = (texto: string) => {
    const novo = mudar("endereco.cep", mascararCepDigitando(texto));
    const cep = somenteDigitos(novo.endereco.cep);
    if (!cepCompleto(cep) || cep === cepBuscado.current) return;
    cepBuscado.current = cep;
    buscaCep.current?.abort();
    const controle = new AbortController();
    buscaCep.current = controle;
    setBuscandoCep(true);
    buscarCep(cep, fetch, controle.signal)
      .then((r) => {
        if (controle.signal.aborted) return;
        if (r.tipo === "ok") {
          setDados((d) => ({ ...d, endereco: preencherComCep(d.endereco, r.endereco) }));
          setErros((e) => ({
            ...e,
            "endereco.cep": undefined,
            ...(r.endereco.rua ? { "endereco.rua": undefined } : {}),
            ...(r.endereco.bairro ? { "endereco.bairro": undefined } : {}),
            ...(r.endereco.cidade ? { "endereco.cidade": undefined } : {}),
            ...(r.endereco.estado ? { "endereco.estado": undefined } : {}),
          }));
          // Com a rua preenchida, o proximo e o numero; CEP geral (sem rua), a rua.
          focar(r.endereco.rua ? "endereco.numero" : "endereco.rua");
        } else {
          // Nao encontrado ou ViaCEP fora: a mensagem fica no CEP; o cliente pode digitar o endereco.
          setErros((e) => ({ ...e, "endereco.cep": r.mensagem }));
          if (r.tipo === "erro") cepBuscado.current = null; // tenta de novo se mexer no CEP
        }
      })
      .catch(() => {})
      .finally(() => {
        if (buscaCep.current === controle) setBuscandoCep(false);
      });
  };

  // Props comuns: name (para o foco), valor, erro inline e validacao ao sair do campo.
  const ligar = (c: CampoTexto) => ({
    name: c,
    value: valorDe(dados, c),
    erro: erros[c] ?? null,
    onBlur: () => {
      if (valorDe(dados, c) !== "") validar(c, dados);
    },
  });

  return (
    <CartaoFormulario titulo="Criar conta">
      <form
        ref={form}
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErroGeral(null);
          const envio = prepararEnvio(dados, hoje());
          if (!envio.ok) {
            setErros(envio.erros);
            const primeiro = CAMPOS_CADASTRO.find((c) => envio.erros[c]);
            if (primeiro) focar(primeiro);
            return;
          }
          cadastrar.mutate(envio.corpo, {
            onSuccess: () => router.push("/login"),
            onError: (erro) => {
              const noCampo = erro instanceof ApiError ? erro.campo : null;
              if (noCampo) {
                setErros((x) => ({ ...x, [noCampo]: erro.message }));
                focar(noCampo);
              } else setErroGeral(erro.message);
            },
          });
        }}
      >
        <Campo rotulo="Nome completo" autoComplete="name" {...ligar("nome")} onChange={(e) => mudar("nome", e.target.value)} />
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          {...ligar("login")}
          onChange={(e) => mudar("login", e.target.value)}
        />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="new-password"
          dica="Mínimo de 8 caracteres"
          {...ligar("senha")}
          onChange={(e) => mudar("senha", e.target.value)}
        />
        <Campo
          rotulo="CPF"
          inputMode="numeric"
          autoComplete="off"
          placeholder="000.000.000-00"
          maxLength={14}
          {...ligar("cpf")}
          // Mascara na digitacao: letras e simbolos nao entram.
          onChange={(e) => mudar("cpf", mascararCpfDigitando(e.target.value))}
        />
        <Campo
          rotulo="Data de nascimento"
          type="date"
          min={limites?.min}
          max={limites?.max}
          {...ligar("dataNascimento")}
          onChange={(e) => mudar("dataNascimento", e.target.value)}
        />
        <Campo
          rotulo="Celular"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="(11) 91234-5678"
          maxLength={15}
          {...ligar("celular")}
          onChange={(e) => mudar("celular", mascararCelularDigitando(e.target.value))}
        />

        <fieldset className="space-y-3 pt-1">
          <legend className="mb-2 text-sm font-semibold text-foreground">Endereço</legend>
          <Campo
            rotulo="CEP"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            maxLength={9}
            dica={buscandoCep ? "Buscando endereço…" : "Preenchemos o endereço a partir do CEP"}
            {...ligar("endereco.cep")}
            onChange={(e) => aoMudarCep(e.target.value)}
          />
          <Campo
            rotulo="Rua"
            autoComplete="address-line1"
            {...ligar("endereco.rua")}
            onChange={(e) => mudar("endereco.rua", e.target.value)}
          />
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
            <Campo
              rotulo="Número"
              autoComplete="off"
              {...ligar("endereco.numero")}
              onChange={(e) => mudar("endereco.numero", e.target.value)}
            />
            <Campo
              rotulo="Complemento (opcional)"
              autoComplete="address-line2"
              {...ligar("endereco.complemento")}
              onChange={(e) => mudar("endereco.complemento", e.target.value)}
            />
          </div>
          <Campo
            rotulo="Bairro"
            autoComplete="address-level3"
            {...ligar("endereco.bairro")}
            onChange={(e) => mudar("endereco.bairro", e.target.value)}
          />
          <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
            <Campo
              rotulo="Cidade"
              autoComplete="address-level2"
              {...ligar("endereco.cidade")}
              onChange={(e) => mudar("endereco.cidade", e.target.value)}
            />
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-text-dim">Estado</span>
              <select
                name="endereco.estado"
                autoComplete="address-level1"
                value={dados.endereco.estado}
                aria-invalid={erros["endereco.estado"] ? true : undefined}
                aria-describedby={erros["endereco.estado"] ? idEstado : undefined}
                onChange={(e) => {
                  const novo = mudar("endereco.estado", e.target.value);
                  validar("endereco.estado", novo);
                }}
                className="w-full rounded-md border border-border bg-surface-2 px-3 py-3 text-sm text-foreground outline-none focus:border-primary aria-invalid:border-destructive [color-scheme:dark]"
              >
                <option value="">UF</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
              {erros["endereco.estado"] && (
                <MensagemCampo id={idEstado} erro>
                  {erros["endereco.estado"]}
                </MensagemCampo>
              )}
            </label>
          </div>
        </fieldset>

        <Campo
          rotulo="Chave Pix"
          autoComplete="off"
          dica="CPF, CNPJ, e-mail, celular com DDD ou chave aleatória"
          {...ligar("chavePix")}
          onChange={(e) => mudar("chavePix", e.target.value)}
        />
        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-corpo text-text-dim">
            <input
              type="checkbox"
              name="aceiteRegulamento"
              checked={dados.aceiteRegulamento}
              aria-invalid={erros.aceiteRegulamento ? true : undefined}
              onChange={(e) => {
                setDados((d) => ({ ...d, aceiteRegulamento: e.target.checked }));
                if (e.target.checked) setErros((x) => ({ ...x, aceiteRegulamento: undefined }));
              }}
              className="mt-px size-5 shrink-0 accent-primary"
            />
            <span>Li e aceito o regulamento. Declaro ter 18 anos ou mais.</span>
          </label>
          {erros.aceiteRegulamento && <MensagemCampo erro>{erros.aceiteRegulamento}</MensagemCampo>}
        </div>
        {erroGeral && <MensagemErro>{erroGeral}</MensagemErro>}
        <BotaoEnviar disabled={cadastrar.isPending}>{cadastrar.isPending ? "Cadastrando…" : "Cadastrar"}</BotaoEnviar>
      </form>
      <p className="mt-4 text-center text-corpo text-text-dim">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-amber-ink hover:underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </CartaoFormulario>
  );
}
