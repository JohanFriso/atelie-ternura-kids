// As contas a receber do Financeiro (Etapa 3C): a PREVISÃO DE ENTRADAS (quanto deve entrar, em 4 faixas de data) e a lista dos pedidos com saldo,
// do mais atrasado ao menos atrasado, com o botão Cobrar (abre o WhatsApp com a mensagem pronta). As contas ficam em js/cobrancas.js; quem
// busca no banco (a função contas_a_receber) é o js/financeiro.js, que entrega as linhas já prontas a `desenhar`.
import { h, icone } from "./dom.js";
import { contar, formatarDataCurta, formatarReais, hoje, linkDoWhatsApp } from "./formatos.js";
import { diasDeAtraso, mensagemDeCobranca, ordenarContas, previsaoDeEntradas, totalAReceber } from "./cobrancas.js";

const $ = (seletor) => document.querySelector(seletor);
const COR_DA_FAIXA = { atrasado: "rosa", este_mes: "menta", proximo_mes: "lilas", depois: "lima" };

// `tela` = a tela Vendas (js/tela.js): o botão Cobrar chama `tela.whatsapp`. Devolve { desenhar, mensagem, limpar, carregadas }.
export function criarContasAReceber(tela) {
  const total = $("#financeiro-total-receber");
  const previsao = $("#financeiro-previsao");
  const caixa = $("#financeiro-receber");
  let carregadas = false; // já chegou uma lista (depois disso, uma falha ao recarregar não apaga o que está à vista)

  // Sem lista à vista: o total, as faixas e a tabela dão lugar a uma frase.
  function mensagem(frase) {
    total.textContent = "";
    previsao.replaceChildren();
    previsao.hidden = true;
    caixa.replaceChildren(h("p", { class: "suave" }, frase));
  }

  // Quanto falta no atraso: "3 dias de atraso", "Vence hoje" ou "No prazo".
  function situacao(dias) {
    if (dias > 0) return h("span", { class: "situacao situacao--atrasada" }, `${contar(dias, "dia", "dias")} de atraso`);
    return h("span", { class: "suave" }, dias === 0 ? "Vence hoje" : "No prazo");
  }

  function linha(conta, dias) {
    const valor = formatarReais(conta.falta);
    const cobrar = linkDoWhatsApp(conta.telefone)
      ? h(
          "button",
          { class: "botao botao--discreto botao--pequeno", type: "button", "aria-label": `Cobrar ${conta.cliente} pelo WhatsApp: faltam ${valor} do pedido ${conta.produto}`, onclick: () => tela.whatsapp(conta.telefone, mensagemDeCobranca(conta)) },
          icone("whatsapp"),
          "Cobrar",
        )
      : h("span", { class: "suave pequeno" }, "Sem telefone");
    return h(
      "tr",
      { "data-pedido": conta.id },
      h("td", { class: "coluna-cliente" }, h("b", {}, conta.cliente), h("br"), h("span", { class: "suave pequeno" }, conta.crianca ?? (conta.avulsa ? "Sem cadastro" : "Própria cliente"))),
      h("td", {}, conta.produto),
      h("td", { class: "direita sem-quebra" }, h("b", {}, valor), h("br"), h("span", { class: "suave pequeno" }, `de ${formatarReais(conta.valorTotal)}`)),
      h("td", { class: "sem-quebra" }, formatarDataCurta(conta.previsto), h("br"), h("span", { class: "suave pequeno" }, conta.entregue ? "já entregue" : "prazo de entrega")),
      h("td", { class: "sem-quebra" }, situacao(dias)),
      h("td", { class: "direita" }, cobrar),
    );
  }

  // `contas` = as contas já prontas (cobrancas.js → prepararContas); `dia` = hoje, "aaaa-mm-dd".
  function desenhar(contas, dia = hoje()) {
    carregadas = true;
    if (!contas.length) return mensagem("Nenhum pedido com saldo a receber. Está tudo pago!");
    total.textContent = `${formatarReais(totalAReceber(contas))} a receber de ${contar(contas.length, "pedido", "pedidos")}.`;
    previsao.hidden = false;
    previsao.replaceChildren(
      ...previsaoDeEntradas(contas, dia).map((faixa) =>
        h(
          "div",
          { class: `indicador indicador--${COR_DA_FAIXA[faixa.chave]}` },
          h("span", { class: "indicador__rotulo" }, faixa.rotulo),
          h("span", { class: "indicador__valor num" }, formatarReais(faixa.total)),
          h("span", { class: "indicador__apoio" }, faixa.quantidade ? contar(faixa.quantidade, "pedido", "pedidos") : "Nenhum pedido"),
        ),
      ),
    );
    caixa.replaceChildren(
      h(
        "div",
        { class: "tabela-caixa" },
        h(
          "table",
          { class: "tabela tabela--simples" },
          h("caption", { class: "visualmente-oculto" }, "Pedidos com saldo a receber, do mais atrasado ao menos atrasado"),
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col" }, "Cliente"),
              h("th", { scope: "col" }, "Produto"),
              h("th", { scope: "col", class: "direita" }, "Falta"),
              h("th", { scope: "col" }, "Previsto para"),
              h("th", { scope: "col" }, "Situação"),
              h("th", { scope: "col" }, h("span", { class: "visualmente-oculto" }, "Cobrar")),
            ),
          ),
          h("tbody", {}, ordenarContas(contas).map((conta) => linha(conta, diasDeAtraso(conta.previsto, dia)))),
        ),
      ),
    );
  }

  return {
    desenhar,
    mensagem,
    // Sai do programa: nada do que estava na tela fica esperando a próxima pessoa.
    limpar(frase) {
      carregadas = false;
      mensagem(frase);
    },
    get carregadas() {
      return carregadas;
    },
  };
}
