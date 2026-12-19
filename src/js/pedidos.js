// Regras dos pedidos, sem tela e sem banco: as etapas do quadro, as contas de dinheiro de um pedido
// e a situação do prazo. (As telas de Produção e de Clientes usam; fácil de conferir isoladamente.)
//
// "Pedido" aqui é a linha como vem do banco, com os pagamentos e os materiais dentro:
//   { valor_total: 380, prazo_entrega: "2026-12-20", etapa: "aprovado", entregue_em: null,
//     pagamentos: [{ valor: 190 }], materiais_pedido: [{ nome: "Tule", valor: 48.5 }], ... }
import { centavos, emReais, formatarReais, hoje, lerReais } from "./formatos.js";

// As 4 colunas do quadro, na ordem do trabalho. `classe` dá a cor da coluna (styles.css).
export const ETAPAS = [
  { id: "aprovado", nome: "Aprovados", classe: "coluna--aprovado" },
  { id: "em_producao", nome: "Em Produção", classe: "coluna--producao" },
  { id: "finalizado", nome: "Finalizado", classe: "coluna--finalizado" },
  { id: "entregue", nome: "Entregue", classe: "coluna--entregue" },
];

// O nome da etapa para falar de UM pedido ("Pedido em produção"), no singular.
export const NOME_DA_ETAPA = { aprovado: "Aprovado", em_producao: "Em produção", finalizado: "Finalizado", entregue: "Entregue" };

// A forma de pagamento como aparece na tela (o banco guarda "pix", "cartao" ou "dinheiro"). O Cartão não é mais
// oferecido no pedido novo, mas continua aqui para o caso de existir algum pedido antigo com ele.
export const NOME_DA_FORMA = { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" };

// ---------- Dinheiro de um pedido (tudo em centavos: ver js/formatos.js) ----------
const somar = (itens) => itens.reduce((total, item) => total + centavos(item.valor), 0);

export const totalPago = (pedido) => somar(pedido.pagamentos);
export const totalMateriais = (pedido) => somar(pedido.materiais_pedido);

// Quanto ainda falta receber. Zero (ou menos) = pago.
export const faltaPagar = (pedido) => centavos(pedido.valor_total) - totalPago(pedido);

// ---------- Prazo ----------
// A etiqueta do prazo de um pedido que ainda não foi entregue: { texto, tipo } (o tipo é a cor do selo).
// `dia` é "hoje" no formato do banco (só passamos outro dia para testar).
export function situacaoDoPrazo(prazo, dia = hoje()) {
  if (prazo === dia) return { texto: "Entrega hoje", tipo: "aviso" };
  if (prazo > dia) return { texto: "No prazo", tipo: "ok" };
  return { texto: "Atrasado", tipo: "erro" };
}

// Atrasado = passou do prazo e ainda não foi entregue.
export const estaAtrasado = (pedido, dia = hoje()) => pedido.etapa !== "entregue" && pedido.prazo_entrega < dia;

// ---------- Ordem dentro de uma coluna ----------
const comparar = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // datas "aaaa-mm-dd" e horas em texto comparam direto

// Quem entrega primeiro aparece primeiro; no empate, o pedido mais antigo.
export const porPrazo = (a, b) => comparar(a.prazo_entrega, b.prazo_entrega) || comparar(a.criado_em, b.criado_em);

// Coluna Entregue: o entregue há menos tempo aparece primeiro.
export const porEntrega = (a, b) => comparar(b.entregue_em, a.entregue_em) || comparar(b.criado_em, a.criado_em);

// ---------- A janela "Editar pedido": conferir o que foi digitado ----------
// `campos` = o texto de cada campo, como está na tela:
//   { produto, quantidade, valor, forma, prazo,
//     pagamentos: [{ valor, data, tipo }],   (tipo: o do pagamento que já existia; null = linha nova)
//     jaTinhaPagamento }                     (o pedido já tinha algum pagamento antes de abrir a janela)
// Devolve { dados, erros }: com tudo certo `dados` está pronto para o banco (valores em reais, linha de pagamento em branco
// ignorada) e `erros` é null; senão `dados` é null e `erros` diz, campo a campo, a frase de cada problema
// ({ produto, quantidade, valor, forma, prazo, pagamentos: [{ valor, data }, ...] com uma posição por linha digitada).
const FORMAS = ["pix", "cartao", "dinheiro"];
const dataValida = (texto) => /^\d{4}-\d{2}-\d{2}$/.test(texto);

export function conferirEdicaoDoPedido(campos, dia = hoje()) {
  const erros = { pagamentos: [] };
  let temErro = false;
  const marcar = (onde, chave, frase) => {
    onde[chave] = frase;
    temErro = true;
  };

  const produto = campos.produto.trim();
  if (!produto) marcar(erros, "produto", "Digite o produto. Exemplo: Vestido de festa.");
  else if (produto.length > 200) marcar(erros, "produto", "O produto pode ter até 200 letras.");

  const quantidade = campos.quantidade.trim();
  if (!/^\d{1,3}$/.test(quantidade) || Number(quantidade) < 1) marcar(erros, "quantidade", "Digite de 1 a 999.");

  const total = lerReais(campos.valor);
  if (total.erro) marcar(erros, "valor", total.erro);
  else if (total.centavos === null) marcar(erros, "valor", "Digite o valor total.");
  else if (total.centavos === 0) marcar(erros, "valor", "O valor total precisa ser maior que zero.");

  if (!FORMAS.includes(campos.forma)) marcar(erros, "forma", "Escolha a forma de pagamento.");

  if (!campos.prazo) marcar(erros, "prazo", "Escolha a data de entrega.");
  else if (campos.prazo.split("-")[0].length > 4 || !dataValida(campos.prazo)) marcar(erros, "prazo", "Confira o ano da data de entrega.");

  const pagamentos = [];
  let somaCentavos = 0;
  let pagamentosOk = true;
  let jaHouveEntrada = campos.jaTinhaPagamento;
  for (const [i, linha] of campos.pagamentos.entries()) {
    const erroDaLinha = {};
    erros.pagamentos[i] = erroDaLinha;
    const valor = lerReais(linha.valor);
    const data = linha.data;
    if (valor.centavos === null && !valor.erro && !data) continue; // linha em branco: ignorada

    if (valor.erro) marcar(erroDaLinha, "valor", valor.erro);
    else if (valor.centavos === null) marcar(erroDaLinha, "valor", "Digite o valor.");
    else if (valor.centavos === 0) marcar(erroDaLinha, "valor", "O valor precisa ser maior que zero.");

    if (!data) marcar(erroDaLinha, "data", "Escolha a data do pagamento.");
    else if (data.split("-")[0].length > 4 || !dataValida(data)) marcar(erroDaLinha, "data", "Confira o ano da data do pagamento.");
    else if (data > dia) marcar(erroDaLinha, "data", "A data do pagamento não pode ser no futuro.");

    if (erroDaLinha.valor || erroDaLinha.data) {
      pagamentosOk = false;
      continue;
    }
    somaCentavos += valor.centavos;
    // Pagamento que já existia mantém o tipo; o novo é a "entrada" (se o pedido ainda não tinha nenhum) ou uma "quitação".
    let tipo = linha.tipo;
    if (!tipo) {
      tipo = jaHouveEntrada ? "quitacao" : "entrada";
    }
    jaHouveEntrada = true;
    pagamentos.push({ valor: emReais(valor.centavos), data, tipo });
  }

  if (!erros.valor && pagamentosOk && somaCentavos > total.centavos) {
    marcar(erros, "valor", `O valor total não pode ser menor do que já foi pago (${formatarReais(somaCentavos)}).`);
  }

  if (temErro) return { dados: null, erros };
  return {
    dados: { produto, quantidade: Number(quantidade), valor_total: emReais(total.centavos), forma_pagamento: campos.forma, prazo_entrega: campos.prazo, pagamentos },
    erros: null,
  };
}

// ---------- "Adicionar produto" a um pedido que já existe ----------
// Soma um produto ao MESMO pedido: o nome do produto ganha ", laço", a quantidade e o valor total aumentam e o que foi pago agora
// entra na lista de pagamentos (dia de hoje). Devolve { dados, erros } no mesmo formato de conferirEdicaoDoPedido; `dados` já é o
// pedido inteiro como ele fica, pronto para a função salvar_pedido do banco (a mesma da janela "Editar pedido").
// `campos` = { produto, quantidade, valor, pago }, o texto de cada campo. `pedido` = o pedido como veio do banco.
export function conferirProdutoNovo(pedido, campos, dia = hoje()) {
  const erros = {};
  const produto = campos.produto.trim();
  if (!produto) erros.produto = "Digite o produto. Exemplo: Laço de cabelo.";

  const quantidade = campos.quantidade.trim();
  if (!/^\d{1,3}$/.test(quantidade) || Number(quantidade) < 1) erros.quantidade = "Digite de 1 a 999.";

  const valor = lerReais(campos.valor);
  if (valor.erro) erros.valor = valor.erro;
  else if (valor.centavos === null) erros.valor = "Digite o valor.";
  else if (valor.centavos === 0) erros.valor = "O valor precisa ser maior que zero.";

  const pago = lerReais(campos.pago); // em branco = nada pago agora
  if (pago.erro) erros.pago = pago.erro;
  else if (valor.centavos !== null && (pago.centavos ?? 0) > valor.centavos) erros.pago = "O valor pago não pode ser maior que o valor deste produto.";

  const nome = `${pedido.produto}, ${produto}`;
  if (!erros.produto && nome.length > 200) erros.produto = "O nome do pedido ficaria com mais de 200 letras. Use um nome mais curto.";
  const soma = pedido.quantidade + Number(quantidade);
  if (!erros.quantidade && soma > 999) erros.quantidade = "A soma das quantidades passaria de 999.";

  if (Object.keys(erros).length) return { dados: null, erros };

  const pagamentos = pedido.pagamentos.map((p) => ({ valor: Number(p.valor), data: p.data, tipo: p.tipo }));
  // Materiais do produto novo (opcional). Só mexemos na lista do pedido se há material novo: os que o pedido já tinha ficam com o nome
  // do produto de antes (se o pedido ainda não estava dividido) e os novos com o nome do produto novo. Sem material novo: null = não mexe.
  let materiais = null;
  const novos = campos.materiais ?? [];
  if (novos.length) {
    const antes = pedido.materiais_pedido ?? [];
    const dividido = antes.some((x) => x.produto);
    materiais = [
      ...antes.map((x) => ({ nome: x.nome, valor: Number(x.valor), produto: x.produto ?? (dividido ? null : pedido.produto) })),
      ...novos.map((x) => ({ nome: x.nome, valor: Number(x.valor), produto })),
    ];
  }
  if (pago.centavos) pagamentos.push({ valor: emReais(pago.centavos), data: dia, tipo: pagamentos.length ? "quitacao" : "entrada" });
  return {
    dados: {
      produto: nome,
      quantidade: soma,
      valor_total: emReais(centavos(pedido.valor_total) + valor.centavos),
      forma_pagamento: pedido.forma_pagamento,
      prazo_entrega: pedido.prazo_entrega,
      pagamentos,
      materiais,
    },
    erros: null,
  };
}

// ---------- Materiais separados por produto ----------
// Cada material pode trazer `produto` (o nome do produto do pedido a que ele pertence; null = sem produto definido). Devolve os grupos para o
// cartão: [{ produto, itens, total (centavos) }], na ordem em que o produto aparece no nome do pedido (os que não aparecem vêm depois, em ordem
// alfabética) e os materiais sem produto por último. Sem nenhum produto marcado sai um grupo só, com produto null: o cartão mostra a lista de sempre.
export function agruparMateriais(materiais, produtoDoPedido = "") {
  const grupos = new Map();
  for (const material of materiais) {
    const chave = material.produto ?? null;
    if (!grupos.has(chave)) grupos.set(chave, { produto: chave, itens: [], total: 0 });
    const grupo = grupos.get(chave);
    grupo.itens.push(material);
    grupo.total += centavos(material.valor);
  }
  const posicao = (grupo) => {
    const i = produtoDoPedido.indexOf(grupo.produto);
    return i < 0 ? Infinity : i;
  };
  return [...grupos.values()].sort(
    (a, b) => (a.produto === null) - (b.produto === null) || comparar(posicao(a), posicao(b)) || (a.produto ?? "").localeCompare(b.produto ?? "", "pt-BR", { sensitivity: "base" }),
  );
}

// ---------- Registrar uma venda antiga ----------
// Uma venda que nunca foi lançada no sistema. Usa as mesmas regras do pedido (conferirEdicaoDoPedido), só que no lugar do prazo há a
// DATA DA VENDA (obrigatória, ano de 4 dígitos, não pode ser no futuro) e todos os pagamentos vêm com a data em que o dinheiro entrou.
// `campos` = { produto, quantidade, valor, forma, dataVenda, pagamentos: [{ valor, data }] }. Devolve { dados, erros } como as outras:
// `dados` = { produto, quantidade, valor_total, forma_pagamento, data_venda, pagamentos: [{ valor, data, tipo }] }.
export function conferirVendaAntiga(campos, dia = hoje()) {
  const data = campos.dataVenda;
  let erroNaData = "";
  if (!data) erroNaData = "Escolha a data da venda.";
  else if (data.split("-")[0].length > 4 || !dataValida(data)) erroNaData = "Confira o ano da data da venda.";
  else if (data > dia) erroNaData = "A data da venda não pode ser no futuro.";

  const { dados, erros } = conferirEdicaoDoPedido(
    { ...campos, prazo: dataValida(data) ? data : dia, jaTinhaPagamento: false, pagamentos: campos.pagamentos.map((p) => ({ ...p, tipo: null })) },
    dia,
  );
  if (!erros && !erroNaData) {
    const { prazo_entrega, ...resto } = dados; // o prazo era só um tapa-buraco para a conferência
    return { dados: { ...resto, data_venda: data }, erros: null };
  }
  const todos = erros ?? { pagamentos: [] };
  if (erroNaData) todos.dataVenda = erroNaData;
  return { dados: null, erros: todos };
}

// ---------- Venda sem cliente cadastrada ----------
// Quem só comprou um laço, por exemplo, pode não estar nos Clientes: na venda antiga a cliente é OPCIONAL. No banco, pedido sem
// cliente = mae_id e crianca_id vazios. Este é o nome que as telas e os papéis mostram no lugar dela.
export const SEM_CADASTRO = "Cliente sem cadastro";

// O valor do campo "Para quem foi a venda" que quer dizer "a própria cliente" (no banco, a criança fica vazia).
export const PROPRIA_CLIENTE = "propria-cliente";

// `mae` = o id da cliente escolhida ("" = sem cadastro); `crianca` = o id da criança, PROPRIA_CLIENTE ou "" (ainda não escolheu);
// `nome` = o nome digitado para quem NÃO está cadastrada (só vale sem cliente; no banco, até 120 letras).
// Devolve { maeId, criancaId, clienteAvulsa, erro, erroNome }: sem cliente, maeId e criancaId ficam vazios (null) e vale o nome (ou null, em
// branco); com cliente é preciso dizer se foi para uma criança ou para ela (`erro`), e o nome é ignorado.
export function conferirQuemComprou(mae, crianca, nome = "") {
  if (mae) {
    if (!crianca) return { maeId: mae, criancaId: null, clienteAvulsa: null, erro: "Escolha a criança ou “A própria cliente”.", erroNome: "" };
    return { maeId: mae, criancaId: crianca === PROPRIA_CLIENTE ? null : crianca, clienteAvulsa: null, erro: "", erroNome: "" };
  }
  const limpo = nome.trim();
  if (limpo.length > 120) return { maeId: null, criancaId: null, clienteAvulsa: null, erro: "", erroNome: "O nome pode ter até 120 letras." };
  return { maeId: null, criancaId: null, clienteAvulsa: limpo || null, erro: "", erroNome: "" };
}

// O nome do comprador numa linha de Vendas (`mae` = a cliente cadastrada, `cliente_avulsa` = o nome digitado de quem não está cadastrada).
export const nomeDoComprador = (venda) => venda.mae ?? venda.cliente_avulsa ?? SEM_CADASTRO;
