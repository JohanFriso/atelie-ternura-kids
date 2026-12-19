// Impressão (Etapa 9, partes B e C): o recibo de uma venda, a ficha de um pedido e o relatório de vendas.
//
// O caminho de cada impressão:
//   1. a tela (Vendas ou Produção) chama imprimirRecibo, imprimirFicha ou imprimirRelatorio;
//   2. aqui se busca o que falta (o pedido e a identidade do ateliê: nome, Instagram e logo) e se monta o "papel": um
//      <article class="papel ..."> que entra na caixa #impressao do index.html;
//   3. window.print() abre a janela de impressão do Windows (a do navegador embutido no programa, o WebView2), com a
//      prévia das páginas. Nela ela escolhe a impressora ou "Salvar como PDF";
//   4. quando essa janela fecha, o navegador avisa (afterprint) e a caixa é esvaziada: nenhum dado de cliente fica
//      esperando na página.
// Na tela a caixa nunca aparece, e no papel só ela aparece. Quem decide isso é o CSS (seção "Impressão" do styles.css).
// O papel sai sempre no tema claro, mesmo com a tela no escuro.
import { banco } from "./banco.js";
import { h } from "./dom.js";
import { ErroDeDados, esperar } from "./erros.js";
import { carregarIdentidade } from "./identidade.js";
import { carregarRoupas, montarLeitura } from "./medidas.js";
import { NOME_DA_ETAPA, NOME_DA_FORMA, SEM_CADASTRO, faltaPagar, nomeDoComprador, totalMateriais, totalPago } from "./pedidos.js";
import { centavos, formatarData, formatarDataDoInstante, formatarReais, formatarTelefone, hoje, porNome } from "./formatos.js";

const caixa = document.querySelector("#impressao");
const TITULO_DA_JANELA = document.title; // volta a ser este depois de imprimir (veja `enviar`)

let ocupado = false; // true enquanto os dados vêm do banco: um segundo clique não empilha outra impressão
let liberarLogo = null; // solta o endereço "blob:" da logo do papel que está na caixa

// Esvazia a caixa e devolve o que a impressão mexeu na página. Pode rodar mais de uma vez sem problema.
function limpar() {
  caixa.replaceChildren();
  document.title = TITULO_DA_JANELA;
  liberarLogo?.();
  liberarLogo = null;
}
// Quando a janela de impressão fecha (imprimiu, salvou o PDF ou cancelou).
window.addEventListener("afterprint", limpar);

// "2026-12-09" → "09-12-2026" (a barra não vale em nome de arquivo).
const paraArquivo = (iso) => formatarData(iso).replaceAll("/", "-");


// =============================================================================
// ENVIAR PARA A IMPRESSORA
// =============================================================================

// Coloca o papel na caixa e abre a janela de impressão. O `titulo` vira o nome que o "Salvar como PDF" sugere para o arquivo.
async function enviar(papel, titulo, identidade) {
  limpar(); // sobra de uma impressão anterior
  liberarLogo = identidade.liberar;
  document.title = titulo;
  caixa.append(papel);
  // A logo e as letras precisam estar prontas antes de a janela abrir, senão a prévia mostraria o quadro da logo vazio.
  await Promise.all([...papel.querySelectorAll("img")].map((imagem) => imagem.decode().catch(() => {})));
  await document.fonts.ready;
  window.print();
}

// O passo a passo comum às três impressões. `buscar` traz os dados (do banco ou da própria tela), `papel` monta o papel
// e `titulo` dá o nome sugerido do arquivo. Devolve uma frase de aviso para a tela (ou null); erros viram ErroDeDados.
async function imprimir({ buscar, papel, titulo }) {
  if (ocupado) return null;
  ocupado = true;
  let identidade = null;
  try {
    const dados = await buscar();
    identidade = await carregarIdentidade();
    await enviar(papel(dados, identidade), titulo(dados), identidade);
    return identidade.aviso;
  } catch (erro) {
    identidade?.liberar();
    limpar();
    throw erro;
  } finally {
    ocupado = false;
  }
}


// =============================================================================
// O QUE CADA PAPEL TRAZ DO BANCO
// =============================================================================

// O pedido inteiro, para o recibo e para a ficha: a mãe (com as medidas dela, que valem no pedido da própria cliente), a criança
// (com as medidas e as anotações), os pagamentos (com a data e o tipo) e os materiais.
const COLUNAS_DO_PEDIDO =
  "id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, etapa, entregue_em, criado_em, status, crianca_id, cliente_avulsa, " +
  "maes(nome, telefone, medidas, medidas_em), criancas(nome, medidas, medidas_em, anotacoes), pagamentos(valor, data, tipo), materiais_pedido(nome, valor)";

async function buscarPedido(id) {
  const pedido = await esperar(banco.from("pedidos").select(COLUNAS_DO_PEDIDO).eq("id", id).maybeSingle());
  if (!pedido) throw new ErroDeDados("Este pedido não foi encontrado. Talvez ele já tenha sido excluído.");
  // Pagamentos do mais antigo para o mais novo (no mesmo dia a entrada vem antes da quitação); materiais em ordem alfabética.
  pedido.pagamentos.sort((a, b) => a.data.localeCompare(b.data) || a.tipo.localeCompare(b.tipo));
  pedido.materiais_pedido.sort(porNome);
  // Pedido da própria cliente (sem criança, `crianca_id` vazio): o banco manda null no lugar da criança, e o papel usa a cliente
  // no lugar dela, com as medidas dela. É o único lugar por onde os papéis recebem o pedido.
  // Venda sem cliente cadastrada (Registrar venda antiga): `maes` também vem vazio, e não há medidas.
  pedido.criancas ??= { nome: pedido.maes?.nome ?? pedido.cliente_avulsa ?? SEM_CADASTRO, medidas: pedido.maes?.medidas ?? {}, medidas_em: pedido.maes?.medidas_em ?? null };
  await carregarRoupas(); // a ficha impressa usa os nomes da lista de roupas (nunca falha: sem ela vale a padrão)
  return pedido;
}


// =============================================================================
// AS TRÊS IMPRESSÕES (o que as telas chamam)
// =============================================================================
// Cada uma devolve uma frase de aviso (ou null) quando deu certo, e lança um ErroDeDados quando não deu.

// Recibo de uma venda (botão "Recibo" da tela Vendas). `id` é o número do pedido.
export function imprimirRecibo(id) {
  return imprimir({
    buscar: () => buscarPedido(id),
    papel: montarRecibo,
    titulo: (pedido) => `Recibo - ${pedido.criancas.nome} - ${paraArquivo(hoje())}`,
  });
}

// Ficha de um pedido (botão "Imprimir" do cartão da tela Produção). `id` é o número do pedido.
export function imprimirFicha(id) {
  return imprimir({
    buscar: () => buscarPedido(id),
    papel: montarFicha,
    titulo: (pedido) => `Ficha do pedido - ${pedido.criancas.nome} - ${paraArquivo(hoje())}`,
  });
}

// Relatório de vendas (botão "Imprimir relatório" da tela Vendas). `relatorio` é o que a tela mostra agora:
//   { de, ate (o período, "aaaa-mm-dd"), indicadores: [{ rotulo, valor, apoio }] (os 5 números, já escritos como na tela),
//     vendas (as linhas da tabela, na ordem e com os filtros de agora), contagem (a frase da tela: "5 vendas, 1 cancelada." ou,
//     com filtro, "Mostrando 2 de 5 vendas."; vazia quando o período não tem nenhuma venda) }
export function imprimirRelatorio(relatorio) {
  return imprimir({
    buscar: async () => relatorio,
    papel: montarRelatorio,
    titulo: () => `Relatório de vendas - ${paraArquivo(relatorio.de)} a ${paraArquivo(relatorio.ate)}`,
  });
}


// =============================================================================
// PEÇAS COMUNS DOS PAPÉIS
// =============================================================================

// O alto de todo papel: a logo (no quadrado, com o ajuste de Minha conta), o nome e o Instagram do ateliê à esquerda;
// o nome do documento e uma ou mais linhas de apoio à direita; embaixo, a costura (o tracejado rosa da marca).
function cabecalho(identidade, titulo, ...apoio) {
  const { logo } = identidade;
  const quadro = h("div", { class: "logo-quadro logo-quadro--papel" }, h("img", { class: "logo-quadro__imagem", src: logo.endereco, alt: "" }));
  // O mesmo ajuste de Minha conta (zoom e posição dentro do quadrado), para o papel mostrar a logo igual à prévia de lá.
  quadro.style.setProperty("--logo-zoom", logo.zoom);
  quadro.style.setProperty("--logo-x", logo.x);
  quadro.style.setProperty("--logo-y", logo.y);
  return h(
    "header",
    { class: "papel__topo" },
    h(
      "div",
      { class: "papel__marca" },
      quadro,
      h("div", {}, h("p", { class: "papel__nome" }, identidade.nome), identidade.instagram ? h("p", { class: "papel__instagram" }, `@${identidade.instagram}`) : null),
    ),
    h("div", { class: "papel__documento" }, h("h1", {}, titulo), apoio.map((linha) => h("p", {}, linha))),
  );
}

// Um par "rótulo / valor" da lista de dados. `larga`: ocupa a linha inteira (as duas colunas).
const dado = (rotulo, valor, larga = false) => h("div", { class: larga ? "papel__larga" : null }, h("dt", {}, rotulo), h("dd", {}, valor));

const produtoComQuantidade = (pedido) => `${pedido.produto} · ${pedido.quantidade} un.`;

// Valor total, o que já foi pago e o que falta (ou "Quitado", ou "Venda cancelada"), alinhados à direita.
function totais(pedido) {
  const falta = faltaPagar(pedido);
  const linha = (rotulo, valor, forte = false) => h("div", { class: forte ? "papel__total papel__total--forte" : "papel__total" }, h("dt", {}, rotulo), h("dd", {}, valor));
  let situacao;
  if (pedido.status === "cancelado") situacao = linha("Situação", h("span", { class: "selo selo--erro" }, "Venda cancelada"), true);
  else if (falta > 0) situacao = linha("Falta pagar", formatarReais(falta), true);
  else situacao = linha("Situação", h("span", { class: "selo selo--ok" }, "Quitado"), true);
  return h("dl", { class: "papel__totais" }, linha("Valor total", formatarReais(centavos(pedido.valor_total))), linha("Total pago", formatarReais(totalPago(pedido))), situacao);
}


// =============================================================================
// RECIBO
// =============================================================================

const NOME_DO_PAGAMENTO = { entrada: "Entrada", quitacao: "Quitação" };

// O recibo vai para a cliente: traz o que ela pagou e quando, e NÃO traz materiais nem lucro (são contas internas do ateliê).
// Venda cancelada também tem recibo (como no desenho aprovado), com uma faixa que diz isso.
function montarRecibo(pedido, identidade) {
  const pagamentos = pedido.pagamentos;
  return h(
    "article",
    { class: "papel papel--recibo" },
    cabecalho(identidade, "Recibo", `Emitido em ${formatarData(hoje())}`),
    pedido.status === "cancelado" ? h("p", { class: "papel__faixa" }, "Venda cancelada") : null,
    h(
      "dl",
      { class: "papel__dados" },
      pedido.maes || pedido.cliente_avulsa ? dado("Cliente", pedido.maes?.nome ?? pedido.cliente_avulsa) : null, // venda sem cliente nem nome: o recibo não tem a linha
      pedido.crianca_id === null ? null : dado("Criança", pedido.criancas.nome), // no pedido da própria cliente, a linha "Cliente" já diz quem é
      dado("Pedido", produtoComQuantidade(pedido), true),
      dado("Pedido feito em", formatarDataDoInstante(pedido.criado_em)),
      dado("Entrega prevista", formatarData(pedido.prazo_entrega)),
      dado("Forma de pagamento", NOME_DA_FORMA[pedido.forma_pagamento] ?? pedido.forma_pagamento),
    ),
    h(
      "section",
      { class: "papel__bloco" },
      h("h2", {}, "Pagamentos"),
      pagamentos.length
        ? h(
            "table",
            { class: "papel__tabela" },
            h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Data"), h("th", { scope: "col" }, "Tipo"), h("th", { scope: "col", class: "direita" }, "Valor"))),
            h(
              "tbody",
              {},
              pagamentos.map((pagamento) =>
                h("tr", {}, h("td", {}, formatarData(pagamento.data)), h("td", {}, NOME_DO_PAGAMENTO[pagamento.tipo] ?? pagamento.tipo), h("td", { class: "direita" }, formatarReais(centavos(pagamento.valor)))),
              ),
            ),
          )
        : h("p", { class: "suave" }, "Nenhum pagamento registrado."),
    ),
    totais(pedido),
    h("p", { class: "papel__fecho" }, "Obrigada pela confiança!"),
  );
}


// =============================================================================
// FICHA DO PEDIDO
// =============================================================================

// A ficha pode passar de uma folha (medidas de várias peças, anotação longa, muitos materiais). A página não tem margem (para o
// navegador não escrever data e endereço nas bordas), então a folga do papel era só o alto da 1ª folha e o fim da última: as
// outras folhas ficavam coladas na borda. Por isso o conteúdo vai numa tabela de uma célula só: o navegador repete o cabeçalho e
// o rodapé de uma tabela em toda folha, e aqui eles são só vãos em branco (a altura está em `.papel__folga`, no styles.css).
function comFolgaEmCadaFolha(conteudo) {
  const vao = () => h("tr", {}, h("td", {}, h("div", { class: "papel__folga" })));
  return h("table", { class: "papel__folhas", role: "presentation" }, h("thead", {}, vao()), h("tbody", {}, h("tr", {}, h("td", {}, conteudo))), h("tfoot", {}, vao()));
}

// A ficha fica com o ateliê, na mesa de costura: o que o cartão do quadro mostra (entrega, produto, valores, materiais) mais
// as medidas e as anotações da criança, que é o que quem costura precisa ter à mão.
function montarFicha(pedido, identidade) {
  const entregue = pedido.etapa === "entregue";
  const mae = pedido.maes;
  const materiais = pedido.materiais_pedido;
  const conteudo = [
    cabecalho(identidade, "Ficha do pedido", `Impressa em ${formatarData(hoje())}`),
    h(
      "section",
      { class: "papel__bloco" },
      h("h2", { class: "papel__crianca" }, pedido.criancas.nome),
      h(
        "dl",
        { class: "papel__dados papel__dados--colado" },
        dado(entregue ? "Entregue em" : "Entrega", formatarData(entregue ? pedido.entregue_em : pedido.prazo_entrega)),
        dado("Etapa", NOME_DA_ETAPA[pedido.etapa] ?? pedido.etapa),
        mae ? dado(pedido.crianca_id === null ? "Cliente" : "Mãe", mae.telefone ? `${mae.nome} · ${formatarTelefone(mae.telefone)}` : mae.nome) : pedido.cliente_avulsa ? dado("Cliente", pedido.cliente_avulsa) : null,
        dado("Pedido", produtoComQuantidade(pedido)),
      ),
    ),
    h("section", { class: "papel__bloco" }, h("h2", {}, "Medidas e anotações"), montarLeitura(pedido.criancas)),
    h(
      "div",
      { class: "papel__duas" },
      h("section", { class: "papel__bloco" }, h("h2", {}, "Valores"), totais(pedido)),
      h(
        "section",
        { class: "papel__bloco" },
        h("h2", {}, "Materiais"),
        materiais.length
          ? [
              h("ul", { class: "papel__materiais" }, materiais.map((material) => h("li", {}, h("span", {}, material.nome), h("span", {}, formatarReais(centavos(material.valor)))))),
              h("p", { class: "papel__soma" }, `Total de materiais: ${formatarReais(totalMateriais(pedido))}`),
            ]
          : h("p", { class: "suave" }, "Nenhum material anotado."),
      ),
    ),
  ];
  return h("article", { class: "papel papel--ficha" }, comFolgaEmCadaFolha(conteudo));
}


// =============================================================================
// RELATÓRIO DE VENDAS
// =============================================================================

// Os 5 números do período, como estão na tela, e a tabela com as vendas que a tela mostra agora (na mesma ordem; se há
// filtro ligado, só as que passam por ele, e a frase da contagem avisa: "Mostrando 2 de 5 vendas.").
function montarRelatorio({ de, ate, indicadores, vendas, contagem }, identidade) {
  return h(
    "article",
    { class: "papel papel--relatorio" },
    cabecalho(identidade, "Relatório de vendas", `Período: ${formatarData(de)} a ${formatarData(ate)}`, `Emitido em ${formatarData(hoje())}`),
    h(
      "div",
      { class: "papel__numeros" },
      indicadores.map(({ rotulo, valor, apoio }) =>
        h("div", { class: "papel__numero" }, h("span", { class: "papel__numero-rotulo" }, rotulo), h("span", { class: "papel__numero-valor" }, valor), h("span", { class: "papel__numero-apoio" }, apoio)),
      ),
    ),
    h(
      "section",
      { class: "papel__bloco" },
      h("h2", {}, "Histórico de vendas"),
      contagem ? h("p", { class: "suave" }, contagem) : null,
      vendas.length
        ? h(
            "table",
            { class: "papel__tabela papel__tabela--relatorio" },
            h(
              "thead",
              {},
              h(
                "tr",
                {},
                ["Data", "Mãe e criança", "Produto", "Pagamento"].map((titulo) => h("th", { scope: "col" }, titulo)),
                h("th", { scope: "col", class: "direita" }, "Valor total"),
                h("th", { scope: "col" }, "Status"),
              ),
            ),
            h("tbody", {}, vendas.map(linhaDoRelatorio)),
          )
        : h("p", {}, contagem ? "Nenhuma venda com esse filtro." : "Nenhuma venda neste período."), // sem frase de contagem = o período não tem vendas
    ),
  );
}

// Uma venda na tabela do relatório (as mesmas colunas da tela, sem os botões).
function linhaDoRelatorio(venda) {
  const cancelada = venda.status === "cancelado";
  return h(
    "tr",
    {},
    h("td", { class: "curto" }, formatarData(venda.dia)),
    h("td", {}, h("b", {}, nomeDoComprador(venda)), h("br"), h("span", { class: "suave" }, venda.crianca ?? (venda.mae ? "Própria cliente" : venda.cliente_avulsa ? "Sem cadastro" : null))),
    h("td", {}, venda.produto, venda.quantidade > 1 ? ` · ${venda.quantidade} un.` : null),
    h("td", { class: "curto" }, NOME_DA_FORMA[venda.forma_pagamento] ?? venda.forma_pagamento),
    h("td", { class: cancelada ? "direita riscado" : "direita" }, formatarReais(centavos(venda.valor_total))),
    h("td", {}, h("span", { class: `selo selo--${cancelada ? "erro" : "ok"}` }, cancelada ? "Cancelada" : "Ativa")),
  );
}
