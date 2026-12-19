// Tela de Vendas (Etapa 9): o período (De / Até), os 5 indicadores e o histórico de vendas, com os botões
// "Recibo" e "Cancelar" de cada venda, o botão "Imprimir relatório" e, nos títulos da tabela, a ordenação e o filtro por coluna.
//
// Quem faz as contas é o banco: a função `resumo_vendas` recebe o período e devolve, de uma vez, os 5 números e
// a lista de vendas. A tela só mostra o que ela devolveu. O que cada número conta (por exemplo, "venda cancelada
// fica fora de tudo") está explicado no começo de supabase/migrations/*_resumo_vendas.sql.
import { banco } from "./banco.js";
import { avatar, h, icone } from "./dom.js";
import { confirmar } from "./dialogo.js";
import { esperar, esperarAlteracao } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { imprimirRecibo, imprimirRelatorio } from "./impressao.js";
import { registrarVendaAntiga } from "./janela-venda-antiga.js";
import { NOME_DA_FORMA, nomeDoComprador } from "./pedidos.js";
import { criarFinanceiro } from "./financeiro.js";
import { esquecerPedidos } from "./producao.js";
import { criarTela } from "./tela.js";
import { centavos, contar, formatarData, formatarDataCurta, formatarReais, hoje } from "./formatos.js";

// ---------- Peças da página ----------
const $ = (seletor) => document.querySelector(seletor);

// A tela tem duas partes ("vistas"): "resumo" (os números e o histórico, daqui) e "financeiro" (despesas e contas, do js/financeiro.js).
// O aviso do topo (tudo certo / erro com "Tentar de novo") é um só, dos dois.
const tela = criarTela("vendas", "resumo");
const financeiro = criarFinanceiro(tela);
const botoesDaParte = document.querySelectorAll("[data-vendas-vista]");
const campoDe = $("#vendas-de");
const campoAte = $("#vendas-ate");
const resultados = $("#vendas-resultados"); // os indicadores e o histórico (somem enquanto o período está errado)
const valores = {
  faturamento: $("#vendas-faturamento"),
  lucro: $("#vendas-lucro"),
  materiais: $("#vendas-materiais"),
  vendas: $("#vendas-quantidade"),
  aReceber: $("#vendas-a-receber"),
};

// Redesign: quando os números mudam (ela trocou o período, ou uma venda nova entrou), cada um CORRE do valor que estava até o novo, em
// menos de meio segundo. Na primeira vez (e se o número não mudou) ele aparece direto: ela consulta a tela toda hora e não precisa
// esperar contagem nenhuma. `mostrado` guarda o número que está na tela (centavos, ou a quantidade de vendas); `alvo`, onde vai parar.
const DURACAO_DA_CONTAGEM = 450;
const mostrado = {};
const alvo = {};
const contagens = {}; // o pedido de quadro (requestAnimationFrame) de cada número que está correndo

function escreverNumero(chave, numero, formatar) {
  cancelAnimationFrame(contagens[chave]);
  alvo[chave] = numero;
  const de = mostrado[chave];
  if (de === undefined || de === numero) {
    mostrado[chave] = numero;
    valores[chave].textContent = formatar(numero);
    return;
  }
  const inicio = performance.now();
  const passo = (agora) => {
    const t = Math.min(1, (agora - inicio) / DURACAO_DA_CONTAGEM);
    const andou = 1 - (1 - t) ** 3; // começa rápido e chega devagar
    mostrado[chave] = t < 1 ? Math.round(de + (numero - de) * andou) : numero; // se ela mudar de novo no meio, o próximo parte daqui
    valores[chave].textContent = formatar(mostrado[chave]);
    if (t < 1) contagens[chave] = requestAnimationFrame(passo);
  };
  contagens[chave] = requestAnimationFrame(passo);
}

// Para as contagens que estão correndo. `terminar`: escreve já o número final (antes de imprimir o relatório, que lê a tela).
function pararContagens(terminar) {
  for (const chave of Object.keys(contagens)) {
    cancelAnimationFrame(contagens[chave]);
    if (terminar && alvo[chave] !== undefined) {
      mostrado[chave] = alvo[chave];
      valores[chave].textContent = chave === "vendas" ? String(alvo[chave]) : formatarReais(alvo[chave]);
    }
  }
}

const tituloDoHistorico = $("#vendas-titulo-historico");
const historico = $("#vendas-historico");
const contagem = $("#vendas-contagem"); // "5 vendas, 1 cancelada." ou, com filtro, "Mostrando 2 de 5 vendas."
const botaoLimpar = $("#vendas-limpar-filtros");
const botaoRelatorio = $("#vendas-imprimir-relatorio"); // "Imprimir relatório", ao lado do título da tela

// Ela mexe nas datas e só buscamos no banco quando para de mexer (digitar um ano passa por anos "0002", "0020"...).
const ESPERA_DO_PERIODO_MS = 400;

// ---------- O que a tela sabe no momento ----------
let carga = 0; // sobe a cada busca e a cada mudança de período: uma resposta que chega atrasada é descartada
let naTela = null; // o período ("de|ate") a que os números da tela pertencem; null = a tela está em branco
let esperaDoPeriodo = null; // o cronômetro da espera acima

// O que ela escolheu na tabela do histórico. Fica guardado aqui (e não dentro da tabela) porque a tabela é desenhada
// de novo a cada busca: depois de cancelar uma venda, por exemplo, ela continua ordenada e filtrada como estava.
let ordem = { coluna: "data", direcao: "desc" }; // abre como o banco entrega: da venda mais nova para a mais antiga
let filtroAberto = false; // a linha de campos "Filtrar…" está à mostra?
let filtros = {}; // o que está digitado em cada campo, por coluna: { pessoa: "camila", status: "cancel" }
let atualizarTabela = null; // a função da tabela que está na tela (o "Limpar filtros" chama); null = não há tabela
let linhasNaTela = []; // as vendas que a tabela mostra agora, na ordem da tela (o relatório impresso leva exatamente esta lista)


// =============================================================================
// PERÍODO (De / Até)
// =============================================================================

// O último dia do mês de uma data "aaaa-mm-dd": "2026-12-08" → "2026-12-31".
function ultimoDiaDoMes(dia) {
  const [ano, mes] = dia.split("-").map(Number);
  const ultimo = new Date(ano, mes, 0).getDate(); // "dia 0" do mês seguinte é o último deste mês
  return `${ano}-${String(mes).padStart(2, "0")}-${ultimo}`;
}

// Confere as duas datas e escreve a frase de erro embaixo do campo errado. Devolve true se dá para buscar.
// (Campo de data incompleto, ou apagado, tem o valor "". Datas "aaaa-mm-dd" comparam direto como texto.)
function periodoValido() {
  const semDe = !campoDe.value;
  const semAte = !campoAte.value;
  const invertido = !semDe && !semAte && campoDe.value > campoAte.value;
  marcarCampo(campoDe, semDe, "Escolha a data inicial.");
  marcarCampo(campoAte, semAte || invertido, semAte ? "Escolha a data final." : "A data final não pode ser antes da inicial.");
  return !semDe && !semAte && !invertido;
}

// Mostra ou esconde os números e o histórico (eles somem enquanto o período está errado).
function mostrarResultados(sim) {
  resultados.hidden = !sim;
  ajustarBotaoDoRelatorio();
}

// O botão "Imprimir relatório" só aparece com números à vista: some com o período errado e enquanto os números chegam.
function ajustarBotaoDoRelatorio() {
  botaoRelatorio.hidden = resultados.hidden || naTela === null;
}

// Ela mexeu em uma das datas.
function periodoMudou() {
  clearTimeout(esperaDoPeriodo);
  carga++; // uma busca que estava a caminho é do período antigo
  if (!periodoValido()) {
    mostrarResultados(false); // números de outro período não ficam à vista com datas erradas
    return;
  }
  mostrarResultados(true);
  esvaziar("Carregando…"); // os números antigos não valem para as datas novas
  esperaDoPeriodo = setTimeout(carregar, ESPERA_DO_PERIODO_MS);
}
campoDe.addEventListener("change", periodoMudou);
campoAte.addEventListener("change", periodoMudou);


// =============================================================================
// CARREGAR E DESENHAR
// =============================================================================

// Põe uma frase no lugar do histórico. A contagem e o "Limpar filtros" são da tabela: somem junto com ela.
function semTabela(frase) {
  atualizarTabela = null;
  linhasNaTela = [];
  contagem.textContent = "";
  botaoLimpar.hidden = true;
  historico.replaceChildren(h("p", { class: "suave" }, frase));
}

// Deixa os 5 números em "—" e põe uma frase no lugar do histórico.
function esvaziar(frase) {
  naTela = null;
  pararContagens(false); // senão uma contagem no meio escreveria por cima do "—"
  for (const valor of Object.values(valores)) valor.textContent = "—";
  semTabela(frase);
  ajustarBotaoDoRelatorio();
}

// Pede ao banco o resumo do período que está nos campos (que já foram conferidos) e desenha.
async function carregar() {
  const minha = ++carga;
  const de = campoDe.value;
  const ate = campoAte.value;
  const periodo = `${de}|${ate}`;
  // Ao voltar para a aba com o mesmo período, os números de antes ficam à vista até os novos chegarem.
  if (naTela !== periodo) esvaziar("Carregando…");
  try {
    const dados = await esperar(banco.rpc("resumo_vendas", { p_de: de, p_ate: ate }));
    if (minha !== carga) return; // ela mexeu nas datas ou saiu: esta resposta não vale mais
    naTela = periodo;
    tela.limparAvisoDeErro();
    desenhar(dados);
  } catch (erro) {
    if (minha !== carga) return;
    if (naTela !== periodo) semTabela("Não foi possível carregar as vendas.");
    tela.avisar("erro", erro.message, carregar);
  }
}

// Escreve os 5 números e a tabela. O banco devolve reais (350, 80.5); a tela trabalha em centavos (formatos.js).
function desenhar(dados) {
  escreverNumero("faturamento", centavos(dados.faturamento), formatarReais);
  escreverNumero("lucro", centavos(dados.lucro), formatarReais);
  escreverNumero("materiais", centavos(dados.materiais), formatarReais);
  escreverNumero("vendas", dados.vendas, String);
  escreverNumero("aReceber", centavos(dados.a_receber), formatarReais);
  if (dados.historico.length) historico.replaceChildren(tabela(dados.historico));
  else semTabela("Nenhuma venda neste período.");
  ajustarBotaoDoRelatorio(); // já há números à vista (o `naTela` foi marcado por quem chamou)
}


// =============================================================================
// HISTÓRICO: UMA LINHA POR VENDA, QUE DÁ PARA ORDENAR E FILTRAR
// =============================================================================

// As colunas de dados da tabela. Cada uma diz:
//   titulo    o nome no cabeçalho;
//   procura   o texto em que o filtro procura (o que a célula mostra; na data vai o ano também, porque a tela
//             esconde o ano das vendas deste ano: "08/12" na tela, mas "12/2026" também acha);
//   chave     o que a ordenação compara, um número ou um texto (sem `chave`, compara o `procura`);
//   primeira  para que lado vai o primeiro clique no título: "asc" (A→Z, menor primeiro, o normal) ou "desc".
const COLUNAS = [
  { id: "data", titulo: "Data", primeira: "desc", procura: (v) => formatarData(v.dia), chave: (v) => v.dia },
  { id: "pessoa", titulo: "Mãe e criança", procura: (v) => `${nomeDoComprador(v)} ${v.crianca ?? (v.mae ? "própria cliente" : "sem cadastro")}` },
  { id: "produto", titulo: "Produto", procura: (v) => (v.quantidade > 1 ? `${v.produto} ${v.quantidade} un.` : v.produto) },
  { id: "pagamento", titulo: "Pagamento", procura: (v) => NOME_DA_FORMA[v.forma_pagamento] ?? v.forma_pagamento },
  { id: "valor", titulo: "Valor total", classe: "direita", procura: (v) => formatarReais(centavos(v.valor_total)), chave: (v) => centavos(v.valor_total) },
  { id: "status", titulo: "Status", procura: (v) => (v.status === "cancelado" ? "Cancelada" : "Ativa") },
];

// Para o filtro, "Câmila", "camila" e "CAMILA" são a mesma coisa. Os espaços também se igualam (o do "R$ 350" não quebra linha).
const simplificar = (texto) => texto.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();

// Ordem alfabética do português (sem ligar para acento nem maiúscula); números pela conta.
const alfabeto = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const compararChaves = (a, b) => (typeof a === "number" ? a - b : alfabeto.compare(a, b));

// A tabela do histórico. Os títulos ordenam (a seta mostra o lado) e o botão "Filtrar" abre uma linha de campos, um por coluna.
// Quando ela ordena ou digita, só o corpo da tabela é refeito: os campos de filtro continuam os mesmos (se fossem
// desenhados de novo, o campo em que ela digita perderia o foco a cada letra).
function tabela(vendas) {
  // Cada venda leva junto a posição em que o banco a entregou (0 = a mais nova) e, de cada coluna, o texto
  // simplificado para o filtro e a chave da ordenação: assim nada disso é recalculado a cada letra digitada.
  const itens = vendas.map((venda, posicao) => ({
    venda,
    posicao,
    procura: COLUNAS.map((coluna) => simplificar(coluna.procura(venda))),
    chaves: COLUNAS.map((coluna) => (coluna.chave ?? coluna.procura)(venda)),
  }));
  const canceladas = vendas.filter((venda) => venda.status === "cancelado").length;

  const titulos = COLUNAS.map((coluna) => ({
    coluna,
    th: h("th", { scope: "col", class: coluna.classe }),
    botao: h("button", { class: "tabela__botao", type: "button", onclick: () => ordenar(coluna) }),
  }));
  for (const { th, botao } of titulos) th.append(botao);

  const campos = COLUNAS.map((coluna) =>
    h("input", {
      class: "campo__entrada tabela__filtro",
      type: "search",
      placeholder: "Filtrar…",
      autocomplete: "off",
      spellcheck: "false",
      "aria-label": `Filtrar por ${coluna.titulo.toLowerCase()}`, // o texto "Filtrar…" some quando ela digita: o leitor de tela precisa do nome do campo
      value: filtros[coluna.id] ?? "",
      oninput: (evento) => {
        filtros[coluna.id] = evento.currentTarget.value;
        atualizar();
      },
    }),
  );
  const botaoFiltrar = h("button", { class: "tabela__botao", type: "button", "aria-controls": "vendas-filtros", onclick: alternarFiltros }, icone("filtro"), "Filtrar");
  const linhaDeFiltros = h("tr", { class: "tabela__filtros", id: "vendas-filtros" }, campos.map((campo) => h("td", {}, campo)), h("td"));
  const linhaVazia = h("tr", {}, h("td", { class: "tabela__vazio", colspan: COLUNAS.length + 1 }, "Nenhuma venda com esse filtro."));
  const corpo = h("tbody");

  // Clicou no título: mesma coluna inverte o lado; outra coluna começa pelo lado "normal" dela.
  function ordenar(coluna) {
    const lado = ordem.coluna === coluna.id ? (ordem.direcao === "asc" ? "desc" : "asc") : (coluna.primeira ?? "asc");
    ordem = { coluna: coluna.id, direcao: lado };
    atualizar();
  }

  // Apertou "Filtrar": mostra ou esconde a linha de campos. Esconder DESLIGA os filtros, para nunca haver venda
  // escondida por um filtro que ela não está vendo.
  function alternarFiltros() {
    filtroAberto = !filtroAberto;
    if (!filtroAberto) filtros = {};
    atualizar();
    if (filtroAberto) campos[0].focus();
  }

  // Põe na tela o que o estado (ordem, filtroAberto, filtros) pede.
  function atualizar() {
    // Títulos: a seta mostra o lado; o leitor de tela ouve o mesmo pelo aria-sort.
    for (const { coluna, th, botao } of titulos) {
      const ativa = ordem.coluna === coluna.id;
      if (ativa) th.setAttribute("aria-sort", ordem.direcao === "asc" ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
      botao.replaceChildren(coluna.titulo, icone(!ativa ? "ordenar" : ordem.direcao === "asc" ? "seta-cima" : "seta-baixo"));
    }

    // Campos de filtro. O valor só é escrito quando foi o programa que o mudou (ela limpou): digitando, o campo já está igual.
    botaoFiltrar.setAttribute("aria-expanded", String(filtroAberto));
    linhaDeFiltros.hidden = !filtroAberto;
    campos.forEach((campo, i) => {
      const texto = filtros[COLUNAS[i].id] ?? "";
      if (campo.value !== texto) campo.value = texto;
    });
    const procurados = COLUNAS.map((coluna) => simplificar(filtros[coluna.id] ?? "")); // "" = coluna sem filtro
    const filtrando = procurados.some(Boolean);

    // Linhas: as que passam por todos os filtros, na ordem escolhida. Venda empatada fica na ordem do banco (a mais nova
    // primeiro quando desce, a mais antiga primeiro quando sobe), assim "Data" de baixo para cima é exatamente o inverso.
    const lugar = COLUNAS.findIndex((coluna) => coluna.id === ordem.coluna);
    const sentido = ordem.direcao === "asc" ? 1 : -1;
    const visiveis = itens
      .filter((item) => procurados.every((texto, i) => item.procura[i].includes(texto)))
      .sort((a, b) => sentido * (compararChaves(a.chaves[lugar], b.chaves[lugar]) || b.posicao - a.posicao));
    linhasNaTela = visiveis.map((item) => item.venda); // o relatório impresso leva esta mesma lista
    corpo.replaceChildren(...(visiveis.length ? visiveis.map((item) => linha(item.venda)) : [linhaVazia]));

    // A frase de cima. Sem filtro ela explica também a diferença para o indicador "Vendas" (que não conta as canceladas).
    const total = contar(vendas.length, "venda", "vendas");
    contagem.textContent = filtrando
      ? `Mostrando ${visiveis.length} de ${total}.`
      : `${total}${canceladas ? `, ${contar(canceladas, "cancelada", "canceladas")}` : ""}.`;
    botaoLimpar.hidden = !filtrando;
  }

  atualizarTabela = atualizar;
  atualizar();

  return h(
    "div",
    { class: "tabela-caixa" },
    h(
      "table",
      { class: "tabela" },
      h("caption", { class: "visualmente-oculto" }, "Vendas do período"),
      h(
        "thead",
        {},
        h("tr", {}, titulos.map(({ th }) => th), h("th", { scope: "col", class: "direita" }, botaoFiltrar)),
        linhaDeFiltros,
      ),
      corpo,
    ),
  );
}

// "Limpar filtros" (no alto do histórico): apaga o que está digitado nos campos. O botão some quando não há mais filtro,
// então o foco vai para o primeiro campo (senão ficaria perdido).
botaoLimpar.addEventListener("click", () => {
  filtros = {};
  atualizarTabela?.();
  historico.querySelector(".tabela__filtro")?.focus();
});

function linha(venda) {
  const cancelada = venda.status === "cancelado";
  const mae = nomeDoComprador(venda); // venda registrada sem cliente cadastrada (Registrar venda antiga): `mae` vem vazio, vale o nome digitado
  const quem = venda.crianca ?? mae; // o pedido da própria cliente não tem criança (`crianca` vem vazio): as frases falam da cliente
  return h(
    "tr",
    { "data-venda": venda.id },
    h("td", { class: "tabela__curto" }, formatarDataCurta(venda.dia)),
    h(
      "td",
      {},
      h("div", { class: "tabela__pessoa" }, avatar(mae), h("div", {}, h("b", {}, mae), h("br"), h("span", { class: "suave pequeno" }, venda.crianca ?? (venda.mae ? "Própria cliente" : venda.cliente_avulsa ? "Sem cadastro" : null)))),
    ),
    // A quantidade só aparece quando passa de 1 (o normal é 1 vestido por pedido).
    h("td", {}, venda.produto, venda.quantidade > 1 ? [h("br"), h("span", { class: "suave pequeno" }, `${venda.quantidade} un.`)] : null),
    h("td", { class: "tabela__curto" }, NOME_DA_FORMA[venda.forma_pagamento] ?? venda.forma_pagamento),
    h("td", { class: cancelada ? "direita riscado" : "direita" }, formatarReais(centavos(venda.valor_total))),
    h("td", {}, h("span", { class: `selo selo--${cancelada ? "erro" : "ok"}` }, cancelada ? "Cancelada" : "Ativa")),
    h(
      "td",
      { class: "direita" },
      h(
        "div",
        { class: "tabela__acoes" },
        // Todas as vendas têm recibo, também a cancelada (que sai com a faixa "Venda cancelada"), como no desenho aprovado.
        h(
          "button",
          {
            class: "botao botao--discreto botao--pequeno",
            type: "button",
            "aria-label": `Imprimir o recibo da venda de ${quem}`, // são vários botões "Recibo": o leitor de tela precisa saber de quem
            onclick: (evento) => tela.imprimindo(evento.currentTarget, () => imprimirRecibo(venda.id)),
          },
          icone("imprimir"),
          "Recibo",
        ),
        // Venda já cancelada não tem mais o que cancelar.
        cancelada
          ? null
          : h(
              "button",
              {
                class: "botao botao--discreto botao--pequeno",
                type: "button",
                "aria-label": `Cancelar a venda de ${quem}`, // são vários botões "Cancelar": o leitor de tela precisa saber de quem
                onclick: (evento) => cancelarVenda(venda, evento.currentTarget),
              },
              icone("cancelar"),
              "Cancelar",
            ),
      ),
    ),
  );
}


// =============================================================================
// IMPRIMIR: O RECIBO DE UMA VENDA E O RELATÓRIO DO PERÍODO
// =============================================================================
// Quem busca o que falta, monta o papel e abre a janela de impressão do Windows é o js/impressao.js; aqui só se escolhe
// o que imprimir e se mostra o erro (ou o aviso) na tela. A mesma janela serve para imprimir e para "Salvar como PDF".

// O relatório leva o que está na tela agora: o período dos números, os 5 indicadores (com o rótulo e a frase de apoio do próprio
// HTML), a frase da contagem e as linhas da tabela na ordem da tela (com os filtros que estiverem ligados).
botaoRelatorio.addEventListener("click", () => {
  if (naTela === null) return;
  pararContagens(true); // o relatório leva os números finais, nunca um do meio da contagem
  const [de, ate] = naTela.split("|");
  tela.imprimindo(botaoRelatorio, () =>
    imprimirRelatorio({
      de,
      ate,
      indicadores: [...resultados.querySelectorAll(".indicador")].map((caixa) => ({
        rotulo: caixa.querySelector(".indicador__rotulo").textContent,
        valor: caixa.querySelector(".indicador__valor").textContent,
        apoio: caixa.querySelector(".indicador__apoio").textContent,
      })),
      vendas: linhasNaTela,
      contagem: contagem.textContent,
    }),
  );
});


// =============================================================================
// CANCELAR UMA VENDA
// =============================================================================

// Cancelar não apaga nada: o pedido continua no banco, só passa a "cancelado" e sai das contas (faturamento, lucro,
// quantidade e "a receber") e do quadro de Produção. Pede confirmação porque o programa não tem como desfazer.
async function cancelarVenda(venda, botao) {
  const pago = centavos(venda.pago);
  const quem = venda.crianca ?? venda.mae ?? venda.cliente_avulsa ?? "uma cliente sem cadastro"; // o pedido da própria cliente não tem criança: a frase fala da cliente
  const sim = await confirmar({
    titulo: "Cancelar esta venda?",
    texto:
      `A venda de ${quem} (${venda.produto}, ${formatarReais(centavos(venda.valor_total))}) deixa de contar no ` +
      "faturamento, no lucro, na quantidade de vendas e no que falta receber. " +
      (pago > 0 ? `Os ${formatarReais(pago)} já pagos também saem do faturamento. ` : "") +
      "Ela continua no histórico, marcada como cancelada. Não dá para desfazer.",
    rotulo: "Sim, cancelar a venda",
    icone: "alerta",
  });
  if (!sim) return;

  botao.disabled = true; // um clique só
  try {
    // O .eq("status", "ativo") garante que só se cancela o que ainda está ativo.
    await esperarAlteracao(banco.from("pedidos").update({ status: "cancelado" }).eq("id", venda.id).eq("status", "ativo").select("id"));
  } catch (erro) {
    botao.disabled = false;
    tela.avisar("erro", erro.message);
    return;
  }

  esquecerPedidos(); // o quadro de Produção guardava este pedido: na próxima vez ele busca de novo
  tela.avisar("ok", `A venda de ${quem} foi cancelada.`);
  esvaziar("Carregando…"); // os números de antes ainda contam esta venda
  await carregar();
  tituloDoHistorico.focus({ preventScroll: true }); // o botão que ela apertou deixou de existir
}


// =============================================================================
// REGISTRAR UMA VENDA ANTIGA
// =============================================================================

// A janela está em js/janela-venda-antiga.js. Depois de gravar, os números são buscados de novo; se a data da venda cai fora do período que está na
// tela, a frase avisa onde procurar (senão pareceria que a venda sumiu).
$("#vendas-registrar-antiga").addEventListener("click", () => {
  registrarVendaAntiga({
    tela,
    aoSalvar({ dia, quem }) {
      esquecerPedidos(); // o quadro de Produção busca de novo: se a venda tem saldo, ela aparece na coluna Entregue
      const fora = periodoValido() && (dia < campoDe.value || dia > campoAte.value);
      tela.avisar("ok", `Venda ${quem ? `de ${quem} ` : ""}registrada em ${formatarData(dia)}.` + (fora ? " Ela não está no período mostrado: mude as datas De e Até para ver." : ""));
      if (periodoValido()) {
        esvaziar("Carregando…"); // os números de antes não contam esta venda
        carregar();
      }
    },
  });
});


// =============================================================================
// TROCAR ENTRE "VENDAS" E "FINANCEIRO"
// =============================================================================

// Mostra a parte pedida ("resumo" ou "financeiro") e marca o botão dela. Quem chama `buscar` quer os dados da parte nova.
function irParaParte(vista, buscar = true) {
  tela.ir(vista);
  for (const botao of botoesDaParte) botao.setAttribute("aria-pressed", String(botao.dataset.vendasVista === vista));
  if (buscar) mostrarParte();
}

for (const botao of botoesDaParte) {
  botao.addEventListener("click", () => {
    if (tela.vista === botao.dataset.vendasVista) return;
    irParaParte(botao.dataset.vendasVista);
    botao.focus({ preventScroll: true }); // o tela.ir() leva o teclado ao título: aqui ele fica no botão que ela apertou
  });
}

// Busca os dados da parte que está à mostra.
function mostrarParte() {
  if (tela.vista === "financeiro") return financeiro.mostrar();
  mostrarResumo();
}


// =============================================================================
// ENTRAR E SAIR DA TELA
// =============================================================================

// Chamada pelo main.js toda vez que a aba Vendas passa a aparecer: busca os dados da parte que ela deixou à mostra.
export function mostrarVendas() {
  mostrarParte();
}

function mostrarResumo() {
  // Primeira vez: o período abre no mês de hoje (do dia 1 ao último dia do mês).
  if (!campoDe.value && !campoAte.value) {
    campoDe.value = `${hoje().slice(0, 8)}01`;
    campoAte.value = ultimoDiaDoMes(hoje());
  }
  clearTimeout(esperaDoPeriodo);
  if (!periodoValido()) {
    mostrarResultados(false); // ela saiu da tela com uma data errada: continua como estava
    return;
  }
  mostrarResultados(true);
  carregar();
}

// Quando ela sai do programa: nada do que estava na tela fica esperando a próxima pessoa.
export function resetarVendas() {
  clearTimeout(esperaDoPeriodo);
  carga++; // respostas que ainda estão a caminho deixam de valer
  ordem = { coluna: "data", direcao: "desc" }; // a ordem e os filtros também não ficam para a próxima pessoa
  filtroAberto = false;
  filtros = {};
  campoDe.value = "";
  campoAte.value = "";
  marcarCampo(campoDe, false);
  marcarCampo(campoAte, false);
  mostrarResultados(true);
  esvaziar("Carregando…");
  for (const chave of Object.keys(mostrado)) delete mostrado[chave]; // a próxima pessoa vê os números dela aparecerem direto, sem contagem
  financeiro.resetar();
  irParaParte("resumo", false); // a próxima pessoa começa na parte "Vendas"
  tela.limparAviso();
}
