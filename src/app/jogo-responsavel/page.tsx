import type { Metadata } from "next";
import Link from "next/link";
import { PaginaLegal } from "@/components/pagina-legal";

export const metadata: Metadata = { title: "Jogo responsável · Dupla Chance" };

/** Mensagem padrao de jogo responsavel. Abre sem o portao de idade (data-sem-portao no molde): o rodape linka aqui. */
export default function JogoResponsavelPage() {
  return (
    <PaginaLegal titulo="Jogo responsável" atualizado="dezembro de 2026" preliminar={false}>
      <section>
        <h2>Aposte com responsabilidade</h2>
        <p>
          Apostar é entretenimento, não uma forma de ganhar dinheiro. Defina antes quanto pode gastar, aposte só o que
          pode perder sem comprometer contas, família ou trabalho, e pare quando deixar de ser diversão.
        </p>
      </section>
      <section>
        <h2>Proibido para menores de 18 anos</h2>
        <p>
          A Dupla Chance é exclusiva para maiores de 18 anos. Se você é responsável por um menor, use os controles
          parentais do aparelho e não compartilhe sua conta.
        </p>
      </section>
      <section>
        <h2>Conheça os riscos</h2>
        <ul>
          <li>Apostar pode causar dependência e perdas financeiras.</li>
          <li>Nenhum resultado é garantido: odds altas significam pouca chance de acerto.</li>
          <li>Não tente recuperar perdas apostando mais.</li>
          <li>Não aposte sob efeito de álcool, sob estresse ou com dinheiro emprestado.</li>
        </ul>
      </section>
      <section>
        <h2>Sinais de alerta</h2>
        <ul>
          <li>Apostar mais do que planejou, ou por mais tempo.</li>
          <li>Esconder de pessoas próximas quanto aposta.</li>
          <li>Sentir ansiedade ou irritação quando não está apostando.</li>
          <li>Deixar de lado compromissos, trabalho ou estudos por causa das apostas.</li>
        </ul>
      </section>
      <section>
        <h2>Ferramentas na sua conta</h2>
        <p>
          Em{" "}
          <Link href="/conta" className="font-semibold text-foreground underline underline-offset-2">
            Minha conta
          </Link>{" "}
          você pode definir um limite por aposta e um limite de perda no período, e se autoexcluir por 24 horas, 7
          dias ou 30 dias. Durante a autoexclusão nenhuma aposta é aceita.
        </p>
      </section>
      <section>
        <h2>Onde buscar ajuda</h2>
        <ul>
          <li>
            <strong className="text-foreground">CVV (Centro de Valorização da Vida)</strong>: ligue 188, gratuito, 24
            horas, ou acesse cvv.org.br.
          </li>
          <li>
            <strong className="text-foreground">Jogadores Anônimos</strong>: grupos de apoio gratuitos em todo o país
            (jogadoresanonimos.com.br).
          </li>
          <li>
            <strong className="text-foreground">CAPS (SUS)</strong>: os Centros de Atenção Psicossocial atendem
            gratuitamente casos de jogo compulsivo. Procure a unidade de saúde mais próxima.
          </li>
        </ul>
      </section>
    </PaginaLegal>
  );
}
