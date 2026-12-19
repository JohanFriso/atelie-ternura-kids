// O gráfico do Financeiro (Etapa 3B): colunas de "Entrou" e "Saiu" nos últimos 12 meses, desenhadas em SVG. O SVG não tem o `h()` do dom.js
// (que só cria elementos HTML), por isso aqui há o `svg()`. Nada de `style=` nem de JS dentro do HTML (a CSP do programa proíbe): as cores e os
// tamanhos vêm das classes do styles.css (.grafico*). Todo texto entra por textContent / nó de texto, nunca como HTML.
// Quem acessa só por leitor de tela ou teclado usa a TABELA logo abaixo do gráfico, que traz os mesmos números; a dica ao passar o mouse é um extra.
import { h } from "./dom.js";
import { abreviacaoDoMes, eixoDoGrafico, nomeDoMes, rotuloDoEixo } from "./financas.js";
import { formatarReais } from "./formatos.js";

const NS = "http://www.w3.org/2000/svg";
const svg = (tag, atributos = {}, ...filhos) => {
  const elemento = document.createElementNS(NS, tag);
  for (const [nome, valor] of Object.entries(atributos)) elemento.setAttribute(nome, valor);
  elemento.append(...filhos.filter(Boolean)); // um filho null/false (uma coluna de valor zero) não vira o texto "null"
  return elemento;
};

// As medidas do desenho. A LARGURA é a da caixa na tela (1 unidade do desenho = 1 px, então o texto de 14 px do styles.css sai de 14 px de verdade,
// em qualquer largura de janela); o programa redesenha quando a janela muda de tamanho. Abaixo de 640 px a caixa rola para o lado.
const LARGURA_MINIMA = 640, ALTURA = 280;
const ESQUERDA = 64, DIREITA = 8; // a esquerda guarda os números do eixo ("R$ 1.500")
const TOPO = 12, BASE = 246;      // o miolo do gráfico vai de TOPO até BASE; embaixo ficam os nomes dos meses
const FOLGA = 2, RAIO = 4;        // 2 px de ar entre as duas colunas do mesmo mês; pontas de cima arredondadas

// A coluna: base reta (apoiada no chão) e as duas pontas de cima com raio de 4 px; numa coluna baixinha o raio encolhe junto com a altura.
function caminhoDaColuna(x, altura, largura) {
  if (altura <= 0) return null;
  const r = Math.min(RAIO, altura, largura / 2);
  return `M${x} ${BASE}V${BASE - altura + r}a${r} ${r} 0 0 1 ${r} ${-r}H${x + largura - r}a${r} ${r} 0 0 1 ${r} ${r}V${BASE}Z`;
}

const chave = (serie) => h("span", { class: `grafico__chave grafico__chave--${serie}`, "aria-hidden": "true" });
const linhaDaDica = (rotulo, valor, serie) => h("div", { class: "grafico__dica-linha" }, h("span", {}, serie ? chave(serie) : null, rotulo), h("strong", { class: "num" }, formatarReais(valor)));

// `meses` = [{ mes: "2026-12", entrou, saiu, sobrou, ... }] (em centavos, do mais antigo ao mais novo); `atual` = o mês que a pessoa escolheu.
export function desenharGrafico({ area, tabela }, meses, atual) {
  const maior = Math.max(...meses.flatMap((m) => [m.entrou, m.saiu]));
  const eixo = eixoDoGrafico(maior);
  const alturaDoMiolo = BASE - TOPO;
  const yDe = (centavos) => BASE - (centavos / eixo.topo) * alturaDoMiolo;
  const alturaDe = (centavos) => (centavos > 0 ? Math.max((centavos / eixo.topo) * alturaDoMiolo, 2) : 0); // R$ 5 num eixo de R$ 40.000 ainda aparece
  const largura = Math.max(LARGURA_MINIMA, area.clientWidth); // a caixa precisa estar à vista para ter largura
  const larguraDoMes = (largura - ESQUERDA - DIREITA) / meses.length;
  const larguraDaColuna = Math.min(24, Math.floor((larguraDoMes - 8) / 2) - FOLGA / 2); // no máximo 24 px de espessura; num mês estreito, mais fina
  const dica = h("div", { class: "grafico__dica", hidden: true, "aria-hidden": "true" });

  const grade = eixo.marcas.flatMap((marca) => [
    svg("line", { class: "grafico__grade", x1: ESQUERDA, x2: largura - DIREITA, y1: yDe(marca), y2: yDe(marca) }),
    svg("text", { class: "grafico__texto", x: ESQUERDA - 8, y: yDe(marca) + 5, "text-anchor": "end" }, rotuloDoEixo(marca, eixo.compacto)),
  ]);

  const colunas = meses.map((m, i) => {
    const esquerda = ESQUERDA + i * larguraDoMes;
    const xEntrou = esquerda + (larguraDoMes - (2 * larguraDaColuna + FOLGA)) / 2;
    const xSaiu = xEntrou + larguraDaColuna + FOLGA;
    const dEntrou = caminhoDaColuna(xEntrou, alturaDe(m.entrou), larguraDaColuna);
    const dSaiu = caminhoDaColuna(xSaiu, alturaDe(m.saiu), larguraDaColuna);
    const banda = svg("rect", { class: "grafico__banda", x: esquerda, y: TOPO, width: larguraDoMes, height: ALTURA - TOPO });
    const grupo = svg(
      "g",
      { class: "grafico__mes", ...(m.mes === atual ? { "data-atual": "" } : {}) },
      banda,
      dEntrou && svg("path", { class: "grafico__coluna grafico__coluna--entrou", d: dEntrou }),
      dSaiu && svg("path", { class: "grafico__coluna grafico__coluna--saiu", d: dSaiu }),
      svg("text", { class: "grafico__texto grafico__texto--mes", x: esquerda + larguraDoMes / 2, y: ALTURA - 8, "text-anchor": "middle" }, abreviacaoDoMes(m.mes, i === 0 || m.mes.endsWith("-01"))),
    );
    grupo.addEventListener("pointerenter", () => mostrarDica(m, banda));
    grupo.addEventListener("pointerleave", () => (dica.hidden = true));
    return grupo;
  });

  function mostrarDica(m, banda) {
    dica.replaceChildren(h("strong", {}, nomeDoMes(m.mes)), linhaDaDica("Entrou", m.entrou, "entrou"), linhaDaDica("Saiu", m.saiu, "saiu"), linhaDaDica("Sobrou", m.sobrou));
    dica.hidden = false;
    // Ao lado do mês (para não cobrir as colunas dele); do lado esquerdo se não couber à direita.
    const caixa = area.getBoundingClientRect();
    const mes = banda.getBoundingClientRect();
    let esquerda = mes.right - caixa.left + 8;
    if (esquerda + dica.offsetWidth > area.clientWidth) esquerda = mes.left - caixa.left - dica.offsetWidth - 8;
    dica.style.setProperty("left", `${Math.max(0, esquerda)}px`);
    dica.style.setProperty("top", "0px");
  }

  const primeiro = meses[0].mes, ultimo = meses.at(-1).mes;
  area.replaceChildren(
    svg(
      "svg",
      { class: "grafico__svg", viewBox: `0 0 ${largura} ${ALTURA}`, role: "img", "aria-label": `Colunas de quanto entrou e quanto saiu em cada mês, de ${nomeDoMes(primeiro)} a ${nomeDoMes(ultimo)}. Os números estão na tabela abaixo do gráfico.` },
      ...grade,
      ...colunas,
    ),
    dica,
  );

  tabela.replaceChildren(
    h(
      "div",
      { class: "tabela-caixa" },
      h(
        "table",
        { class: "tabela tabela--simples" },
        h("caption", { class: "visualmente-oculto" }, `Entrou, saiu e sobrou em cada um dos últimos ${meses.length} meses`),
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Mês"), h("th", { scope: "col", class: "direita" }, "Entrou"), h("th", { scope: "col", class: "direita" }, "Saiu"), h("th", { scope: "col", class: "direita" }, "Sobrou"))),
        h(
          "tbody",
          {},
          meses.map((m) =>
            h("tr", {}, h("th", { scope: "row" }, nomeDoMes(m.mes)), h("td", { class: "direita" }, formatarReais(m.entrou)), h("td", { class: "direita" }, formatarReais(m.saiu)), h("td", { class: "direita" }, formatarReais(m.sobrou))),
          ),
        ),
      ),
    ),
  );
}
