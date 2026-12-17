import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import JogoResponsavelPage from "@/app/jogo-responsavel/page";
import { PaginaLegal } from "./pagina-legal";
import { LINKS_RODAPE, RodapeInstitucional } from "./rodape-institucional";

const raiz = join(__dirname, "..");

describe("RodapeInstitucional", () => {
  const html = renderToStaticMarkup(createElement(RodapeInstitucional));

  it("traz o selo 18+, a frase e os links para Termos, Privacidade e Jogo responsavel", () => {
    expect(html).toContain("18+");
    expect(html).toContain("Aposte com responsabilidade");
    for (const href of ["/termos", "/privacidade", "/jogo-responsavel"]) expect(html).toContain(`href="${href}"`);
    expect(LINKS_RODAPE).toHaveLength(3);
  });

  it("esta no layout raiz: aparece em todas as paginas", () => {
    const layout = readFileSync(join(raiz, "app/layout.tsx"), "utf8");
    expect(layout).toMatch(/<RodapeInstitucional \/>/);
    // Dentro do site-conteudo (depois das paginas), nao fora: o portao de idade o esconde junto.
    expect(layout.indexOf("<RodapeInstitucional />")).toBeGreaterThan(layout.indexOf('className="site-conteudo"'));
  });
});

describe("/jogo-responsavel", () => {
  const html = renderToStaticMarkup(createElement(JogoResponsavelPage));

  it("responde com a mensagem padrao: responsabilidade, +18, riscos e onde buscar ajuda", () => {
    expect(html).toContain("Jogo responsável");
    expect(html).toContain("Aposte com responsabilidade");
    expect(html).toContain("menores de 18");
    expect(html).toContain("Conheça os riscos");
    expect(html).toContain("Onde buscar ajuda");
    expect(html).toContain("188");
  });

  it("abre sem o portao de idade e sem o aviso de rascunho juridico", () => {
    expect(html).toContain("data-sem-portao");
    expect(html).not.toContain("revisão jurídica");
    // Termos/Privacidade continuam com o aviso.
    expect(renderToStaticMarkup(createElement(PaginaLegal, { titulo: "T", atualizado: "x" } as Parameters<typeof PaginaLegal>[0], "conteudo"))).toContain("revisão jurídica");
  });
});
