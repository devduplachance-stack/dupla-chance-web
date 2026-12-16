import { Vitrine } from "@/features/vitrine/vitrine";

/** Home publica: a landing do futebol (a mesma de /futebol). Login so no canto do cabecalho. */
export default function Home() {
  return <Vitrine esporte="futebol" />;
}
