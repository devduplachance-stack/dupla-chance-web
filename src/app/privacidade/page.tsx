import type { Metadata } from "next";
import { PaginaLegal } from "@/components/pagina-legal";

export const metadata: Metadata = { title: "Política de Privacidade · Dupla Chance" };

// Rascunho: estrutura da Politica, sem texto juridico definitivo (ver PaginaLegal). Os itens
// descritivos refletem o que o sistema faz hoje; bases legais, prazos e direitos ficam para o juridico.
export default function PrivacidadePage() {
  return (
    <PaginaLegal titulo="Política de Privacidade" atualizado="dezembro de 2026">
      <section>
        <h2>1. Dados que tratamos</h2>
        <ul>
          <li>Dados de cadastro e de acesso à conta (login e senha, guardada de forma cifrada).</li>
          <li>Configuração da verificação em duas etapas, quando ativada.</li>
          <li>Apostas, movimentações de saldo e registros de auditoria das operações.</li>
        </ul>
      </section>
      <section>
        <h2>2. Dados guardados no seu navegador</h2>
        <ul>
          <li>A confirmação de que você tem 18 anos ou mais, para não perguntar a cada visita.</li>
          <li>A sessão de acesso, enquanto você estiver conectado.</li>
        </ul>
      </section>
      <section>
        <h2>3. Para que usamos</h2>
        <p>Finalidades e bases legais de cada tratamento (LGPD). Conteúdo a definir.</p>
      </section>
      <section>
        <h2>4. Compartilhamento e retenção</h2>
        <p>Com quem os dados podem ser compartilhados e por quanto tempo são mantidos. Conteúdo a definir.</p>
      </section>
      <section>
        <h2>5. Seus direitos</h2>
        <p>Como exercer os direitos de titular previstos na LGPD e o canal do encarregado. Conteúdo a definir.</p>
      </section>
    </PaginaLegal>
  );
}
