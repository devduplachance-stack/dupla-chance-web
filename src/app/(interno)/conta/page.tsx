import type { Metadata } from "next";
import { MinhaConta } from "@/features/conta/minha-conta";

export const metadata: Metadata = {
  title: "Minha conta · Dupla Chance",
};

export default function ContaPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-lg font-semibold">Minha conta</h1>
      <MinhaConta />
    </main>
  );
}
