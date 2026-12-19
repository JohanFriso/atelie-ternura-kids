// A parte "Financeiro" da tela Vendas (Etapa 3). Até agora: (3A) o mês e as DESPESAS AVULSAS dele (aluguel, luz, embalagem, frete...), com o total do
// mês e os botões de criar, editar e excluir; (3B) o RESULTADO DO MÊS (Entrou / Saiu / Sobrou) e o gráfico dos últimos 12 meses, que vêm da função
// resumo_financeiro do banco; (3C) as CONTAS A RECEBER e a PREVISÃO DE ENTRADAS (função contas_a_receber), que não dependem do mês escolhido.
// Quem escolhe entre "Vendas" e "Financeiro" é o js/vendas.js, que chama `mostrar()` quando esta parte passa a aparecer.
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { confirmar } from "./dialogo.js";
import { esperar, esperarAlteracao } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { abrirDespesa } from "./janela-despesa.js";
import { limitesDoMes, mesValido, totalDasDespesas } from "./despesas.js";
import { prepararContas } from "./cobrancas.js";
import { criarContasAReceber } from "./contas-a-receber.js";
import { nomeDoMes, resultadoDoMes } from "./financas.js";
import { desenharGrafico } from "./grafico-financeiro.js";
import { centavos, contar, formatarData, formatarDataCurta, formatarReais, hoje } from "./formatos.js";

const $ = (seletor) => document.querySelector(seletor);

// `tela` = a tela Vendas (js/tela.js): os avisos do alto e o "modo salvando" das janelas. Devolve { mostrar, resetar }.
export function criarFinanceiro(tela) {
  const campoMes = $("#financeiro-mes");
  const total = $("#financeiro-total-despesas");
  const caixa = $("#financeiro-despesas");
  const titulo = $("#financeiro-titulo-despesas");
  const tituloResultado = $("#financeiro-titulo-resultado");
  const entrou = $("#financeiro-entrou");
  const saiu = $("#financeiro-saiu");
  const saiuApoio = $("#financeiro-saiu-apoio");
  const sobrou = $("#financeiro-sobrou");
  const sobrouApoio = $("#financeiro-sobrou-apoio");
  const avisoResultado = $("#financeiro-resultado-aviso");
  const grafico = $("#financeiro-grafico");
  const contas = criarContasAReceber(tela);
  let carga = 0; // sobe a cada busca: a resposta de uma busca antiga (outro mês, ou ela saiu) é descartada
  let mesNaTela = null; // o mês cujas despesas estão à vista; null = nenhum
  let resultadoNaTela = null; // o mês cujo resultado (cartões e gráfico) está à vista; null = nenhum
  let doGrafico = null; // { meses, mes } do gráfico desenhado: ele se redesenha quando a janela muda de largura

  const mensagem = (frase) => caixa.replaceChildren(h("p", { class: "suave" }, frase));

  // Os três cartões, o título e o gráfico sem nada (antes de chegar o resultado de um mês, ou quando ele não pôde ser lido).
  function limparResultado(frase) {
    resultadoNaTela = null;
    tituloResultado.textContent = "Resultado do mês";
    for (const valor of [entrou, saiu, sobrou]) valor.textContent = "—";
    saiuApoio.textContent = "Materiais e despesas avulsas";
    sobrouApoio.textContent = "Entrou menos Saiu";
    avisoResultado.textContent = frase;
    grafico.hidden = true;
  }

  async function carregar() {
    const minha = ++carga;
    if (!mesValido(campoMes.value)) {
      mesNaTela = null;
      marcarCampo(campoMes, true, "Escolha o mês.");
      total.textContent = "";
      mensagem("Escolha um mês para ver as despesas.");
      limparResultado("Escolha um mês para ver o resultado.");
      return; // (as contas a receber não dependem do mês: ficam como estão)
    }
    marcarCampo(campoMes, false);
    const mes = campoMes.value;
    if (mesNaTela !== mes) {
      total.textContent = "";
      mensagem("Carregando…");
    }
    if (resultadoNaTela !== mes) limparResultado("Carregando…");
    if (!contas.carregadas) contas.mensagem("Carregando…");
    const { de, ate } = limitesDoMes(mes);
    // As três buscas (a lista de despesas, o resultado do mês e as contas a receber) andam juntas; se uma falha, as outras continuam valendo.
    const [despesas, resumo, receber] = await Promise.allSettled([
      esperar(banco.from("despesas").select("id, data, categoria, descricao, valor").gte("data", de).lte("data", ate).order("data", { ascending: false }).order("criado_em", { ascending: false })),
      esperar(banco.rpc("resumo_financeiro", { p_mes: `${mes}-01` })),
      esperar(banco.rpc("contas_a_receber")),
    ]);
    if (minha !== carga) return; // ela mudou o mês ou saiu: esta resposta não vale mais
    if (despesas.status === "fulfilled") {
      mesNaTela = mes;
      desenhar(despesas.value, mes);
    } else if (mesNaTela !== mes) mensagem("Não foi possível carregar as despesas.");
    if (resumo.status === "fulfilled" && Array.isArray(resumo.value) && resumo.value.length) desenharResultado(resumo.value, mes);
    else if (resultadoNaTela !== mes) limparResultado("Não foi possível carregar o resultado do mês.");
    if (receber.status === "fulfilled" && Array.isArray(receber.value)) contas.desenhar(prepararContas(receber.value));
    else if (!contas.carregadas) contas.mensagem("Não foi possível carregar as contas a receber.");
    const falha = [despesas, resumo, receber].find((busca) => busca.status === "rejected");
    if (falha) tela.avisar("erro", falha.reason.message, carregar);
    else tela.limparAvisoDeErro();
  }

  // O resultado do mês: os três cartões e o gráfico. `resumo` = os 12 meses que a função do banco devolve, o último é o mês escolhido.
  function desenharResultado(resumo, mes) {
    const meses = resumo.map((m) => ({ mes: m.mes, ...resultadoDoMes(m) }));
    const doMes = meses.at(-1);
    resultadoNaTela = mes;
    tituloResultado.textContent = `Resultado de ${nomeDoMes(mes)}`;
    entrou.textContent = formatarReais(doMes.entrou);
    saiu.textContent = formatarReais(doMes.saiu);
    saiuApoio.textContent = `Materiais ${formatarReais(doMes.materiais)} + despesas ${formatarReais(doMes.despesas)}`;
    sobrou.textContent = formatarReais(doMes.sobrou);
    sobrouApoio.textContent = doMes.sobrou < 0 ? "Saiu mais do que entrou" : "Entrou menos Saiu";
    const semMovimento = meses.every((m) => m.entrou === 0 && m.saiu === 0);
    avisoResultado.textContent = semMovimento ? "Ainda não entrou nem saiu dinheiro nestes 12 meses." : "";
    grafico.hidden = semMovimento;
    doGrafico = semMovimento ? null : { meses, mes };
    redesenharGrafico();
  }

  // O gráfico mede a caixa onde está: por isso só é (re)desenhado com a caixa à vista.
  function redesenharGrafico() {
    if (doGrafico && !grafico.hidden && grafico.offsetParent) desenharGrafico({ area: $("#financeiro-grafico-area"), tabela: $("#financeiro-grafico-tabela") }, doGrafico.meses, doGrafico.mes);
  }

  function desenhar(despesas, mes) {
    total.textContent = despesas.length ? `${contar(despesas.length, "despesa", "despesas")} em ${nomeDoMes(mes)}: ${formatarReais(totalDasDespesas(despesas))}` : "";
    if (!despesas.length) return mensagem(`Nenhuma despesa em ${nomeDoMes(mes)}.`);
    caixa.replaceChildren(
      h(
        "div",
        { class: "tabela-caixa" },
        h(
          "table",
          { class: "tabela tabela--simples" },
          h("caption", { class: "visualmente-oculto" }, `Despesas de ${nomeDoMes(mes)}`),
          h(
            "thead",
            {},
            h("tr", {}, h("th", { scope: "col" }, "Data"), h("th", { scope: "col" }, "Categoria"), h("th", { scope: "col" }, "Descrição"), h("th", { scope: "col", class: "direita" }, "Valor"), h("th", { scope: "col" }, h("span", { class: "visualmente-oculto" }, "Ações"))),
          ),
          h("tbody", {}, despesas.map(linha)),
        ),
      ),
    );
  }

  function linha(despesa) {
    const quem = `${despesa.categoria} de ${formatarData(despesa.data)}`; // são vários botões iguais: o leitor de tela precisa saber de qual despesa
    return h(
      "tr",
      { "data-despesa": despesa.id },
      h("td", { class: "tabela__curto" }, formatarDataCurta(despesa.data)),
      h("td", {}, despesa.categoria),
      h("td", {}, despesa.descricao),
      h("td", { class: "direita" }, formatarReais(centavos(despesa.valor))),
      h(
        "td",
        { class: "direita" },
        h(
          "div",
          { class: "tabela__acoes" },
          h("button", { class: "botao botao--discreto botao--pequeno", type: "button", "aria-label": `Editar a despesa ${quem}`, onclick: () => editar(despesa) }, icone("editar"), "Editar"),
          h("button", { class: "botao botao--discreto botao--pequeno", type: "button", "aria-label": `Excluir a despesa ${quem}`, onclick: (evento) => excluir(despesa, evento.currentTarget) }, icone("excluir"), "Excluir"),
        ),
      ),
    );
  }

  // A data que uma despesa nova já traz: hoje, se o mês à vista é o de hoje; senão o dia 1 do mês à vista.
  const diaPadrao = () => (mesValido(campoMes.value) && campoMes.value !== hoje().slice(0, 7) ? `${campoMes.value}-01` : hoje());

  // Depois de gravar: a frase, e a lista de novo. Se a data caiu em outro mês, a frase diz onde procurar (senão pareceria que a despesa sumiu).
  function depoisDeSalvar({ dia, editou }) {
    const fora = !mesValido(campoMes.value) || dia.slice(0, 7) !== campoMes.value;
    tela.avisar("ok", `Despesa ${editou ? "alterada" : "registrada"} em ${formatarData(dia)}.` + (fora ? ` Ela está em ${nomeDoMes(dia.slice(0, 7))}: mude o mês para ver.` : ""));
    carregar();
  }

  function editar(despesa) {
    abrirDespesa({ tela, despesa, dia: diaPadrao(), aoSalvar: depoisDeSalvar });
  }

  async function excluir(despesa, botao) {
    const sim = await confirmar({
      titulo: "Excluir esta despesa?",
      texto: `${despesa.categoria}${despesa.descricao ? ` (${despesa.descricao})` : ""}, ${formatarReais(centavos(despesa.valor))}, de ${formatarData(despesa.data)}. Ela deixa de contar no financeiro. Não dá para desfazer.`,
      rotulo: "Sim, excluir a despesa",
    });
    if (!sim) return;
    botao.disabled = true; // um clique só
    try {
      await esperarAlteracao(banco.from("despesas").delete().eq("id", despesa.id).select("id"));
    } catch (erro) {
      botao.disabled = false;
      tela.avisar("erro", erro.message);
      return;
    }
    tela.avisar("ok", "A despesa foi excluída.");
    await carregar();
    titulo.focus({ preventScroll: true }); // o botão que ela apertou deixou de existir
  }

  $("#financeiro-nova-despesa").addEventListener("click", () => abrirDespesa({ tela, dia: diaPadrao(), aoSalvar: depoisDeSalvar }));
  campoMes.addEventListener("input", carregar);
  let larguraDaJanela = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth !== larguraDaJanela) {
      larguraDaJanela = window.innerWidth;
      redesenharGrafico();
    }
  });

  return {
    // Chamada toda vez que a parte Financeiro passa a aparecer (a primeira vez, o mês abre no de hoje).
    mostrar() {
      if (!campoMes.value) campoMes.value = hoje().slice(0, 7);
      carregar();
    },
    // Quando ela sai do programa: nada do que estava na tela fica esperando a próxima pessoa.
    resetar() {
      carga++; // respostas que ainda estão a caminho deixam de valer
      mesNaTela = null;
      campoMes.value = "";
      marcarCampo(campoMes, false);
      total.textContent = "";
      mensagem("Carregando…");
      limparResultado("Carregando…");
      contas.limpar("Carregando…");
      doGrafico = null;
      $("#financeiro-grafico-area").replaceChildren();
      $("#financeiro-grafico-tabela").replaceChildren();
    },
  };
}
