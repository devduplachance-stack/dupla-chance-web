import type { Metadata } from "next";
import { FormularioCadastro } from "@/features/identidade/formulario-cadastro";

export const metadata: Metadata = {
  title: "Criar conta · Dupla Chance",
};

export default function CadastroPage() {
  return <FormularioCadastro />;
}
