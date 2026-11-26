import type { Metadata } from "next";
import { AtivarDoisFatores } from "@/features/seguranca/ativar-dois-fatores";

export const metadata: Metadata = {
  title: "Segurança · Dupla Chance",
};

/** Segurança da conta: qualquer perfil logado (o layout de (interno) ja exige login). */
export default function SegurancaPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-lg font-semibold">Segurança</h1>
      <AtivarDoisFatores />
    </main>
  );
}
