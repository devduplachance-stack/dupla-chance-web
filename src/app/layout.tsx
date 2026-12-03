import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Saira_Condensed } from "next/font/google";
import { NavPrincipal } from "@/components/nav-principal";
import { UsuarioLogado } from "@/components/usuario-logado";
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
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>
          <header className="sticky top-0 z-50 border-b border-border bg-card">
            <div className="flex h-[58px] w-full items-center gap-[18px] px-4">
              <Link href="/" aria-label="Dupla Chance" className="flex shrink-0 items-center gap-[9px]">
                <span
                  aria-hidden
                  className="grid h-[27px] w-[38px] place-items-center rounded-[5px] bg-foreground font-heading text-[17px] font-extrabold italic tracking-[-0.04em] text-primary"
                >
                  DC
                </span>
                <span className="hidden font-heading text-lg font-extrabold uppercase sm:inline">
                  Dupla <span className="font-semibold text-text-dim">Chance</span>
                </span>
              </Link>
              <NavPrincipal />
              <UsuarioLogado />
            </div>
          </header>
          {children}
        </Providers>
      </body>
    </html>
  );
}
