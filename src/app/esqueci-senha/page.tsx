import type { Metadata } from "next";
import { FormularioEsqueciSenha } from "@/features/identidade/formulario-esqueci-senha";

export const metadata: Metadata = {
  title: "Esqueci minha senha · Dupla Chance",
};

export default function EsqueciSenhaPage() {
  return <FormularioEsqueciSenha />;
}
