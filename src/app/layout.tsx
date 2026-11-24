import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { SeletorCliente } from "@/components/seletor-cliente";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dupla Chance",
  description: "Apostas esportivas",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>
          <header className="border-b border-border bg-card">
            <div className="mx-auto flex h-12 max-w-6xl items-center gap-6 px-4">
              <Link href="/" className="font-semibold tracking-tight">
                Dupla <span className="text-emerald-400">Chance</span>
              </Link>
              <nav className="flex gap-4 text-sm text-muted-foreground">
                <Link href="/jogos" className="hover:text-foreground">
                  Jogos
                </Link>
              </nav>
              <SeletorCliente />
            </div>
          </header>
          {children}
        </Providers>
      </body>
    </html>
  );
}
