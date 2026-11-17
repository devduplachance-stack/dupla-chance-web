import Link from "next/link";

// "/" redireciona para /jogos pelo next.config (redirects). Esta pagina so aparece se o
// redirecionamento for removido.
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <Link href="/jogos" className="underline underline-offset-4">
        Ver jogos
      </Link>
    </main>
  );
}
