// Teste das contas da janela "Editar pedido" (src/js/pedidos.js, conferirEdicaoDoPedido), sem navegador e sem banco.
// Uso, na pasta do projeto:   node ferramentas/testar-pedidos.mjs
import assert from "node:assert/strict";
import { PROPRIA_CLIENTE, agruparMateriais, conferirEdicaoDoPedido, conferirProdutoNovo, conferirQuemComprou, conferirVendaAntiga } from "../src/js/pedidos.js";

let passaram = 0;
function cenario(nome, corpo) {
  try {
    corpo();
  } catch (erro) {
    console.log(`FALHOU  ${nome}`);
    throw erro;
  }
  passaram++;
  console.log(`OK      ${nome}`);
}

const HOJE = "2026-12-19";
const bom = () => ({
  produto: "  Vestido de festa ", quantidade: "2", valor: "380,50", forma: "pix", prazo: "2026-12-30",
  pagamentos: [{ valor: "190,25", data: "2026-12-10", tipo: "entrada" }, { valor: "", data: "", tipo: "quitacao" }],
});
const conferir = (campos) => conferirEdicaoDoPedido(campos, HOJE);

cenario("tudo certo: monta os dados para o banco (valores em reais, linha em branco ignorada, produto sem espaços nas pontas)", () => {
  const { dados, erros } = conferir(bom());
  assert.equal(erros, null);
  assert.deepEqual(dados, {
    produto: "Vestido de festa", quantidade: 2, valor_total: 380.5, forma_pagamento: "pix", prazo_entrega: "2026-12-30",
    pagamentos: [{ valor: 190.25, data: "2026-12-10", tipo: "entrada" }],
  });
});

cenario("campos do pedido: cada problema aponta o campo certo com a frase", () => {
  const { dados, erros } = conferir({ ...bom(), produto: "  ", quantidade: "0", valor: "", forma: "", prazo: "" });
  assert.equal(dados, null);
  assert.equal(erros.produto, "Digite o produto. Exemplo: Vestido de festa.");
  assert.equal(erros.quantidade, "Digite de 1 a 999.");
  assert.equal(erros.valor, "Digite o valor total.");
  assert.equal(erros.forma, "Escolha a forma de pagamento.");
  assert.equal(erros.prazo, "Escolha a data de entrega.");
});

cenario("valor total zero, valor com letra, produto com mais de 200 letras e ano com 5 dígitos", () => {
  assert.equal(conferir({ ...bom(), valor: "0" }).erros.valor, "O valor total precisa ser maior que zero.");
  assert.match(conferir({ ...bom(), valor: "abc" }).erros.valor, /Use só números/);
  assert.equal(conferir({ ...bom(), produto: "x".repeat(201) }).erros.produto, "O produto pode ter até 200 letras.");
  assert.equal(conferir({ ...bom(), prazo: "20266-12-30" }).erros.prazo, "Confira o ano da data de entrega.");
});

cenario("pagamentos: valor e data conferidos por linha (posição na lista), data no futuro recusada", () => {
  const { erros } = conferir({
    ...bom(),
    pagamentos: [
      { valor: "", data: "2026-12-01", tipo: "entrada" },
      { valor: "0", data: "2026-12-01", tipo: "quitacao" },
      { valor: "10", data: "", tipo: "quitacao" },
      { valor: "10", data: "2026-12-20", tipo: "quitacao" },
      { valor: "10", data: "20266-01-01", tipo: "quitacao" },
      { valor: "abc", data: "2026-12-01", tipo: "quitacao" },
    ],
  });
  assert.equal(erros.pagamentos[0].valor, "Digite o valor.");
  assert.equal(erros.pagamentos[1].valor, "O valor precisa ser maior que zero.");
  assert.equal(erros.pagamentos[2].data, "Escolha a data do pagamento.");
  assert.equal(erros.pagamentos[3].data, "A data do pagamento não pode ser no futuro.");
  assert.equal(erros.pagamentos[4].data, "Confira o ano da data do pagamento.");
  assert.match(erros.pagamentos[5].valor, /Use só números/);
});

cenario("o total pago não pode passar do valor total (o aviso fica no valor total e diz quanto já foi pago)", () => {
  const { erros } = conferir({ ...bom(), valor: "100", pagamentos: [{ valor: "60", data: "2026-12-01", tipo: "entrada" }, { valor: "50", data: "2026-12-02", tipo: "quitacao" }] });
  assert.equal(erros.valor.replace(/\u00a0/g, " "), "O valor total não pode ser menor do que já foi pago (R$ 110,00).");
  // pagar exatamente o total é permitido (pedido quitado)
  const ok = conferir({ ...bom(), valor: "110", pagamentos: [{ valor: "60", data: "2026-12-01", tipo: "entrada" }, { valor: "50", data: "2026-12-02", tipo: "quitacao" }] });
  assert.equal(ok.erros, null);
});

cenario("linha nova de pagamento: o tipo é 'entrada' só se o pedido não tinha pagamento, senão 'quitacao'", () => {
  const novo = (jaTinha) => conferir({ ...bom(), jaTinhaPagamento: jaTinha, pagamentos: [{ valor: "10", data: "2026-12-01", tipo: null }] }).dados.pagamentos[0].tipo;
  assert.equal(novo(false), "entrada");
  assert.equal(novo(true), "quitacao");
});

cenario("sem nenhum pagamento é válido (lista vazia)", () => {
  const { dados, erros } = conferir({ ...bom(), pagamentos: [] });
  assert.equal(erros, null);
  assert.deepEqual(dados.pagamentos, []);
});

// ---------- "Adicionar produto" ao pedido que já existe (soma no mesmo cartão) ----------
const pedidoAntigo = () => ({
  produto: "toucas cirúrgicas", quantidade: 23, valor_total: "529.00", forma_pagamento: "pix", prazo_entrega: "2027-05-01",
  pagamentos: [{ valor: "100.00", data: "2026-12-10", tipo: "entrada" }],
});
const juntar = (campos, pedido = pedidoAntigo()) => conferirProdutoNovo(pedido, { produto: "laço", quantidade: "2", valor: "30,50", pago: "10", ...campos }, HOJE);

cenario("adicionar produto: soma nome, quantidade e valor, guarda o prazo e a forma, e lança o que foi pago hoje como quitação", () => {
  const { dados, erros } = juntar({});
  assert.equal(erros, null);
  assert.deepEqual(dados, {
    produto: "toucas cirúrgicas, laço", quantidade: 25, valor_total: 559.5, forma_pagamento: "pix", prazo_entrega: "2027-05-01",
    pagamentos: [{ valor: 100, data: "2026-12-10", tipo: "entrada" }, { valor: 10, data: HOJE, tipo: "quitacao" }],
    materiais: null,
  });
});

cenario("adicionar produto: sem nada pago não cria pagamento; pedido sem pagamento nenhum recebe 'entrada'", () => {
  assert.equal(juntar({ pago: "" }).dados.pagamentos.length, 1);
  const semPagamento = { ...pedidoAntigo(), pagamentos: [] };
  assert.deepEqual(juntar({}, semPagamento).dados.pagamentos, [{ valor: 10, data: HOJE, tipo: "entrada" }]);
});

cenario("adicionar produto: cada campo tem sua frase de erro", () => {
  const { dados, erros } = juntar({ produto: " ", quantidade: "0", valor: "", pago: "x" });
  assert.equal(dados, null);
  assert.equal(erros.produto, "Digite o produto. Exemplo: Laço de cabelo.");
  assert.equal(erros.quantidade, "Digite de 1 a 999.");
  assert.equal(erros.valor, "Digite o valor.");
  assert.match(erros.pago, /Use só números/);
  assert.equal(juntar({ valor: "0" }).erros.valor, "O valor precisa ser maior que zero.");
  assert.equal(juntar({ pago: "31" }).erros.pago, "O valor pago não pode ser maior que o valor deste produto.");
  assert.equal(juntar({ pago: "30,51" }).erros.pago, "O valor pago não pode ser maior que o valor deste produto."); // 1 centavo a mais já é erro
  assert.equal(juntar({ pago: "30,50" }).erros, null); // pagar o produto inteiro é permitido
});

cenario("adicionar produto: o pedido não pode passar de 200 letras no nome nem de 999 unidades", () => {
  assert.equal(juntar({ produto: "x".repeat(190) }).erros.produto, "O nome do pedido ficaria com mais de 200 letras. Use um nome mais curto.");
  assert.equal(juntar({ quantidade: "977" }).erros.quantidade, "A soma das quantidades passaria de 999.");
  assert.equal(juntar({ quantidade: "976" }).erros, null); // 23 + 976 = 999: pode
});

// ---------- Materiais separados por produto ----------
const m = (nome, valor, produto = null) => ({ nome, valor, produto });

cenario("agrupar materiais: sem nenhum produto marcado é um grupo só, sem título (o cartão fica como sempre foi)", () => {
  const grupos = agruparMateriais([m("tecido", "60.00"), m("zíper", 5)], "toucas");
  assert.deepEqual(grupos, [{ produto: null, itens: [m("tecido", "60.00"), m("zíper", 5)], total: 6500 }]);
  assert.deepEqual(agruparMateriais([], "toucas"), []);
});

cenario("agrupar materiais: um grupo por produto, na ordem em que o produto aparece no nome do pedido, com o subtotal; sem produto vai por último", () => {
  const lista = [m("fita", "15", "laço"), m("avulso", "1"), m("tecido", "60", "toucas cirúrgicas"), m("tricoline", "38.5", "toucas cirúrgicas"), m("renda", "2", "outro")];
  const grupos = agruparMateriais(lista, "toucas cirúrgicas, laço");
  assert.deepEqual(grupos.map((g) => [g.produto, g.total, g.itens.map((i) => i.nome)]), [
    ["toucas cirúrgicas", 9850, ["tecido", "tricoline"]],
    ["laço", 1500, ["fita"]],
    ["outro", 200, ["renda"]], // produto que não está no nome: depois dos que estão, em ordem alfabética
    [null, 100, ["avulso"]],
  ]);
});

cenario("adicionar produto com materiais: os de antes ficam com o nome do produto de antes e os novos com o nome do produto novo", () => {
  const pedido = { ...pedidoAntigo(), materiais_pedido: [{ nome: "gabardine", valor: "60.00", produto: null }] };
  const { dados, erros } = juntar({ materiais: [{ nome: "fita", valor: 15 }] }, pedido);
  assert.equal(erros, null);
  assert.deepEqual(dados.materiais, [
    { nome: "gabardine", valor: 60, produto: "toucas cirúrgicas" },
    { nome: "fita", valor: 15, produto: "laço" },
  ]);
});

cenario("adicionar produto com materiais: pedido que já estava dividido mantém os produtos de antes (e o que está sem produto continua sem)", () => {
  const pedido = { ...pedidoAntigo(), produto: "toucas cirúrgicas, laço", materiais_pedido: [{ nome: "a", valor: 1, produto: "laço" }, { nome: "b", valor: 2, produto: null }] };
  const { dados } = juntar({ produto: "fralda", materiais: [{ nome: "c", valor: 3 }] }, pedido);
  assert.deepEqual(dados.materiais, [{ nome: "a", valor: 1, produto: "laço" }, { nome: "b", valor: 2, produto: null }, { nome: "c", valor: 3, produto: "fralda" }]);
});

cenario("adicionar produto sem materiais: a lista de materiais do pedido não é mexida (materiais null)", () => {
  assert.equal(juntar({}).dados.materiais, null);
  assert.equal(juntar({ materiais: [] }).dados.materiais, null);
});

// ---------- Registrar uma venda antiga (nunca lançada no sistema) ----------
const vendaBoa = (extra = {}) => ({
  produto: " Vestido de noiva ", quantidade: "1", valor: "800,00", forma: "dinheiro", dataVenda: "2026-05-10",
  pagamentos: [{ valor: "400", data: "2026-05-10" }, { valor: "400", data: "2026-06-20" }, { valor: "", data: "" }],
  ...extra,
});
const venda = (extra) => conferirVendaAntiga(vendaBoa(extra), HOJE);

cenario("venda antiga: monta os dados (data da venda, o primeiro pagamento é a entrada e os outros são quitação, linha em branco ignorada)", () => {
  const { dados, erros } = venda();
  assert.equal(erros, null);
  assert.deepEqual(dados, {
    produto: "Vestido de noiva", quantidade: 1, valor_total: 800, forma_pagamento: "dinheiro", data_venda: "2026-05-10",
    pagamentos: [{ valor: 400, data: "2026-05-10", tipo: "entrada" }, { valor: 400, data: "2026-06-20", tipo: "quitacao" }],
  });
  assert.equal(venda({ pagamentos: [] }).erros, null); // venda sem nada pago ainda também vale
});

cenario("venda antiga: a data da venda é obrigatória, tem ano de 4 dígitos e não pode ser no futuro", () => {
  assert.equal(venda({ dataVenda: "" }).erros.dataVenda, "Escolha a data da venda.");
  assert.equal(venda({ dataVenda: "20266-05-10" }).erros.dataVenda, "Confira o ano da data da venda.");
  assert.equal(venda({ dataVenda: "2026-12-20" }).erros.dataVenda, "A data da venda não pode ser no futuro.");
  assert.equal(venda({ dataVenda: HOJE }).erros, null); // hoje pode
  assert.equal(venda({ dataVenda: "" }).erros.prazo, undefined); // o prazo da conferência de pedido não aparece para ela
});

cenario("venda antiga: os erros dos outros campos aparecem junto com o da data (produto, pagamento no futuro)", () => {
  const { dados, erros } = venda({ dataVenda: "", produto: "", pagamentos: [{ valor: "60", data: "2026-12-25" }] });
  assert.equal(dados, null);
  assert.equal(erros.dataVenda, "Escolha a data da venda.");
  assert.equal(erros.produto, "Digite o produto. Exemplo: Vestido de festa.");
  assert.equal(erros.pagamentos[0].data, "A data do pagamento não pode ser no futuro.");
});

cenario("venda antiga: o total pago não pode passar do valor da venda", () => {
  const { erros } = venda({ valor: "100", pagamentos: [{ valor: "60", data: "2026-05-10" }, { valor: "60", data: "2026-05-11" }] });
  assert.equal(erros.valor.replace(/\u00a0/g, " "), "O valor total não pode ser menor do que já foi pago (R$ 120,00).");
});

cenario("venda antiga: a cliente é opcional (quem só comprou um laço pode não estar cadastrada): sem cliente, nada de criança", () => {
  const vazio = { maeId: null, criancaId: null, clienteAvulsa: null, erro: "", erroNome: "" };
  assert.deepEqual(conferirQuemComprou("", ""), vazio);
  // uma criança escolhida antes (e que sobrou no campo) não vale sem a cliente
  assert.deepEqual(conferirQuemComprou("", "id-da-bia"), vazio);
});

cenario("venda antiga: sem cliente cadastrada dá para escrever o nome dela (sem os espaços das pontas; em branco vale como sem nome)", () => {
  assert.equal(conferirQuemComprou("", "", "  Maria da vizinha  ").clienteAvulsa, "Maria da vizinha");
  assert.equal(conferirQuemComprou("", "", "   ").clienteAvulsa, null);
  assert.equal(conferirQuemComprou("", "", "M".repeat(120)).erroNome, "");
  const longo = conferirQuemComprou("", "", "M".repeat(121));
  assert.equal(longo.erroNome, "O nome pode ter até 120 letras.");
  assert.equal(longo.clienteAvulsa, null);
});

cenario("venda antiga: com cliente é preciso escolher a criança ou a própria cliente (que vira criança vazia), e o nome digitado não vale", () => {
  const ana = { maeId: "id-da-ana", clienteAvulsa: null, erroNome: "" };
  assert.deepEqual(conferirQuemComprou("id-da-ana", "id-da-bia"), { ...ana, criancaId: "id-da-bia", erro: "" });
  assert.deepEqual(conferirQuemComprou("id-da-ana", PROPRIA_CLIENTE, "Maria"), { ...ana, criancaId: null, erro: "" });
  assert.equal(conferirQuemComprou("id-da-ana", "", "Maria").erro, "Escolha a criança ou “A própria cliente”.");
  assert.equal(conferirQuemComprou("id-da-ana", "id-da-bia", "M".repeat(500)).erroNome, ""); // o campo nem aparece com cliente
});

console.log(`\n${passaram} cenários, todos os cenários passaram.`);
