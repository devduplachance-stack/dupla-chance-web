import type { Metadata } from "next";
import { FormularioLogin } from "@/features/identidade/formulario-login";

export const metadata: Metadata = {
  title: "Entrar · Dupla Chance",
};

export default function LoginPage() {
  return <FormularioLogin />;
}
