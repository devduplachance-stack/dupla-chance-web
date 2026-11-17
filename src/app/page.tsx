import { redirect } from "next/navigation";

// Por enquanto a home e a lista de jogos.
export default function Home() {
  redirect("/jogos");
}
