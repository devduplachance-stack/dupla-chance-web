import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Saira_Condensed } from "next/font/google";
import { NavPrincipal } from "@/components/nav-principal";
import { RodapeInstitucional } from "@/components/rodape-institucional";
import { UsuarioLogado } from "@/components/usuario-logado";
import { SCRIPT_MAIORIDADE } from "@/features/entrada/maioridade";
import { PortaoIdade } from "@/features/entrada/portao-idade";
import { AlternarTema } from "@/features/tema/alternar-tema";
import { SCRIPT_TEMA } from "@/features/tema/tema";
import { BuscaTopo } from "@/features/vitrine/busca-topo";
import { Providers } from "./providers";
import "./globals.css";

// Inter e fonte variavel: um arquivo cobre os pesos 400-800 do prototipo.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Titulos: pesos 600/700/800. A Saira Condensed NAO tem italico no Google Fonts (o pedido
// "ital,1,700/800" do prototipo volta so com as faces normais): o italico dos titulos e sintetizado
// pelo navegador a partir de font-style: italic, exatamente como no design/dc-v3.html.
const saira = Saira_Condensed({
  variable: "--font-saira",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Dupla Chance",
  description: "Apostas esportivas",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`dark ${inter.variable} ${saira.variable} h-full antialiased`}
      // Os scripts abaixo poem data-maior e o tema (data-theme, .dark, color-scheme) no <html> antes da
      // hidratacao. "dark" no className e o padrao sem JS.
      suppressHydrationWarning
    >
      <head>
        {/* Antes da pintura: quem ja confirmou 18+ nao ve o portao piscar (ver features/entrada). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MAIORIDADE }} />
        {/* Antes da pintura: o tema salvo (ou o do sistema, na 1a visita) sem piscar o escuro. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <PortaoIdade />
        <Providers>
          <div className="site-conteudo">
            <header className="sticky top-0 z-50 border-b border-border bg-card">
              {/* Celular: duas linhas (logo + conta + tema; embaixo, a nav rolavel na largura toda).
                  sm+: uma linha de 58px. */}
              <div className="flex w-full flex-wrap items-center gap-x-3 px-4 sm:h-[58px] sm:flex-nowrap sm:gap-x-5">
                <Link href="/" aria-label="Dupla Chance" className="flex min-h-[58px] shrink-0 items-center gap-2 sm:min-h-0">
                  <span
                    aria-hidden
                    className="grid h-[27px] w-[38px] place-items-center rounded-xs bg-foreground font-heading text-lg font-extrabold italic tracking-[-0.04em] text-primary"
                  >
                    DC
                  </span>
                  <span className="hidden font-heading text-lg font-extrabold uppercase sm:inline">
                    Dupla <span className="font-semibold text-text-dim">Chance</span>
                  </span>
                </Link>
                {/* usePathname numa rota dinamica (/jogo/[id]) so resolve na requisicao: a nav chega
                    logo depois do HTML. Nas rotas estaticas sai pronta no prerender. */}
                <Suspense fallback={<div className="order-last h-11 basis-full sm:order-none sm:h-auto sm:flex-1 sm:basis-auto" />}>
                  <NavPrincipal />
                </Suspense>
                <UsuarioLogado />
                {/* Lupa: busca jogo, time ou liga (catalogo do feed no backend). */}
                <BuscaTopo />
                <AlternarTema />
              </div>
            </header>
            {children}
            <RodapeInstitucional />
          </div>
        </Providers>
      </body>
    </html>
  );
}
