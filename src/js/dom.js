// Ajudantes para montar pedaços da tela com JavaScript.
//
// Regra de segurança: nomes, telefones e anotações das clientes entram na tela SEMPRE como texto puro,
// nunca como HTML. Assim, um nome como "<b>oi</b>" aparece escrito, sem virar código.

// h("div", { class: "cartao" }, "texto", outroElemento)  →  <div class="cartao">texto…</div>
//  • atributo com valor false, null ou undefined é ignorado; true liga o atributo (ex.: hidden: true);
//  • atributo que começa com "on" (onclick, onchange…) vira um "ouvinte" de evento.
export function h(tag, atributos = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === false || valor == null) continue;
    if (nome.startsWith("on")) elemento.addEventListener(nome.slice(2), valor);
    else elemento.setAttribute(nome, valor === true ? "" : valor);
  }
  // append() aceita textos e elementos; os textos entram como texto puro.
  elemento.append(...filhos.flat().filter((filho) => filho != null && filho !== false));
  return elemento;
}

// Ícone do conjunto que fica no começo do index.html (#i-nome). O nome vem sempre do código,
// nunca de algo que alguém digitou.
export function icone(nome) {
  const ns = "http://www.w3.org/2000/svg"; // svg precisa deste "endereço" para o navegador entender
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "icone");
  svg.setAttribute("aria-hidden", "true"); // o texto ao lado do ícone é que "fala" para o leitor de tela
  const uso = document.createElementNS(ns, "use");
  uso.setAttribute("href", `#i-${nome}`);
  svg.append(uso);
  return svg;
}

// Iniciais da bolinha: "Camila Rocha" → "CR"; "Ana" → "A".
function iniciais(nome) {
  const letras = nome.trim().split(/\s+/).map((palavra) => Array.from(palavra)[0]);
  return (letras.length > 1 ? letras[0] + letras.at(-1) : letras[0]).toUpperCase();
}

// A bolinha com as iniciais (mães e crianças). A cor vem do nome: a mesma pessoa tem sempre a mesma cor,
// em qualquer tela (Clientes e Vendas).
export function avatar(nome, grande = false) {
  const soma = Array.from(nome).reduce((total, letra) => total + letra.codePointAt(0), 0);
  const cor = ["rosa", "lilas", "menta", "lima"][soma % 4];
  return h("span", { class: `avatar avatar--${cor}${grande ? " avatar--grande" : ""}`, "aria-hidden": "true" }, iniciais(nome));
}
