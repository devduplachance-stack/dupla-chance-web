import { RequerLogin } from "@/components/requer-login";

/** Telas internas (/jogos e as proximas): so com login. */
export default function LayoutInterno({ children }: { children: React.ReactNode }) {
  return <RequerLogin>{children}</RequerLogin>;
}
