// Regras dos pedidos, sem tela e sem banco: as etapas do quadro, as contas de dinheiro de um pedido
// e a situação do prazo. (As telas de Produção e de Clientes usam; fácil de conferir isoladamente.)
//
// "Pedido" aqui é a linha como vem do banco, com os pagamentos e os materiais dentro:
//   { valor_total: 380, prazo_entrega: "2026-12-20", etapa: "aprovado", entregue_em: null,
//     pagamentos: [{ valor: 190 }], materiais_pedido: [{ nome: "Tule", valor: 48.5 }], ... }
import { centavos, hoje } from "./formatos.js";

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
