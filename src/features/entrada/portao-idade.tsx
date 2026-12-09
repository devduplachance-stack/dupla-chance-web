"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { TRACO_ICONE } from "@/components/icones";
import { ATRIBUTO_MAIORIDADE, guardarMaioridade } from "./maioridade";

/**
 * Portao de entrada (view "Entrada" do design/redesign.html): aparece na primeira visita, antes do
 * site. Quem mostra ou esconde e o CSS (globals.css, secao "Portao de idade"), pelo atributo
 * data-maior no <html>: o script do <head> poe o atributo antes da pintura para quem ja confirmou,
 * entao o portao nao pisca. Enquanto ele esta na tela, o resto do site fica fora da pagina (display:
 * none), inclusive para teclado e leitor de tela. Termos e Privacidade abrem sem o portao.
 */
export function PortaoIdade() {
  const [restrito, setRestrito] = useState(false);

  function confirmar() {
    // Se o navegador nao deixar guardar, libera so esta visita.
    guardarMaioridade();
    document.documentElement.setAttribute(ATRIBUTO_MAIORIDADE, "");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="portao-titulo"
      className="portao-idade min-h-dvh place-items-center bg-[radial-gradient(120%_90%_at_50%_-10%,color-mix(in_srgb,var(--primary)_12%,var(--background))_0%,var(--background)_60%)] px-4 pt-10 pb-20"
    >
      <div className="w-full max-w-[440px] text-center">
        <span
          aria-hidden
          className="mb-5 inline-grid h-11 w-[62px] place-items-center rounded-[9px] bg-foreground font-heading text-[27px] font-extrabold italic tracking-[-0.04em] text-primary"
        >
          DC
        </span>

        {restrito ? (
          <>
            <Titulo>Acesso restrito</Titulo>
            <p className="mx-auto mb-[22px] max-w-[34ch] text-[15px] text-text-dim">
              A Dupla Chance é destinada apenas a pessoas com 18 anos ou mais. Volte quando atingir a maioridade.
            </p>
            <p className="mt-5 text-xs leading-relaxed text-text-faint">
              Precisa de apoio? Procure orientação sobre jogo responsável com um serviço especializado da sua região.
            </p>
            <button type="button" onClick={() => setRestrito(false)} className={`${botao} ${botaoSecundario} mt-5`}>
              Voltar
            </button>
          </>
        ) : (
          <>
            <Titulo>
              Bem-vindo à
              <br />
              Dupla Chance
            </Titulo>
            <p className="mx-auto mb-[22px] max-w-[34ch] text-[15px] text-text-dim">
              Odds de futebol, bilhete simples ou múltiplo, e acompanhamento das suas apostas em um só lugar.
            </p>
            <p className="mb-3.5 text-[15px] font-semibold">Você tem 18 anos ou mais?</p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={confirmar}
                className={`${botao} bg-primary text-primary-foreground hover:bg-orange-deep`}
              >
                Tenho 18+
              </button>
              <button type="button" onClick={() => setRestrito(true)} className={`${botao} ${botaoSecundario}`}>
                Sou menor de 18
              </button>
            </div>
            <div className="mt-[18px] flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-[11px] py-[5px] text-[11px] font-bold text-amber-ink">
                <ShieldCheck aria-hidden size={13} strokeWidth={TRACO_ICONE} />
                Proibido para menores de 18
              </span>
            </div>
            <p className="mt-5 text-xs leading-relaxed text-text-faint">
              Ao entrar, você concorda com os{" "}
              <Link href="/termos" className={link}>
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" className={link}>
                Política de Privacidade
              </Link>
              .
              <br />
              Aposta é entretenimento adulto. Jogue com responsabilidade.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const botao = "block w-full rounded-xl p-[15px] text-[15px] font-bold transition-colors";
const botaoSecundario = "border border-border bg-transparent text-text-dim hover:border-text-faint hover:text-foreground";
const link = "text-amber-ink underline underline-offset-2";

function Titulo({ children }: { children: ReactNode }) {
  return (
    <h1
      id="portao-titulo"
      className="mb-2.5 font-heading text-[40px] leading-[0.95] font-extrabold uppercase italic"
    >
      {children}
    </h1>
  );
}
