import type { Metadata } from "next";
import { MinhaConta } from "@/features/conta/minha-conta";

export const metadata: Metadata = {
  title: "Minha conta · Dupla Chance",
};

export default function ContaPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-[14px] pb-16">
      <h1 className="titulo-pagina mb-[14px]">Minha conta</h1>
      <MinhaConta />
    </main>
  );
}
