import type { Metadata } from "next";
import { PaginaLegal } from "@/components/pagina-legal";

export const metadata: Metadata = { title: "Termos de Uso · Dupla Chance" };

// Rascunho: estrutura dos Termos, sem texto juridico definitivo (ver PaginaLegal).
export default function TermosPage() {
  return (
    <PaginaLegal titulo="Termos de Uso" atualizado="dezembro de 2026">
      <section>
        <h2>1. Sobre o serviço</h2>
        <p>
          A Dupla Chance é uma plataforma de apostas esportivas em ambiente de teste. Esta seção vai descrever o
          serviço oferecido, quem o opera e as autorizações aplicáveis.
        </p>
      </section>
      <section>
        <h2>2. Quem pode usar</h2>
        <ul>
          <li>Apenas pessoas com 18 anos ou mais.</li>
          <li>Demais requisitos de elegibilidade (a definir na versão final).</li>
        </ul>
      </section>
      <section>
        <h2>3. Conta e segurança</h2>
        <p>
          Responsabilidades do titular pela conta e pelas credenciais, uso da verificação em duas etapas e regras
          para bloqueio de contas. Conteúdo a definir.
        </p>
      </section>
      <section>
        <h2>4. Apostas</h2>
        <p>
          Como as apostas são aceitas, liquidadas e canceladas, limites e tratamento de odds alteradas. Conteúdo a
          definir.
        </p>
      </section>
      <section>
        <h2>5. Jogo responsável</h2>
        <p>
          Aposta é entretenimento adulto, não fonte de renda. Esta seção vai trazer as ferramentas de controle e os
          canais de apoio disponíveis.
        </p>
      </section>
      <section>
        <h2>6. Alterações e contato</h2>
        <p>Como os termos podem mudar e como falar com a operação. Conteúdo a definir.</p>
      </section>
    </PaginaLegal>
  );
}
