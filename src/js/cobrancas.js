// As contas a receber (Etapa 3C), sem tela e sem banco: o que a função contas_a_receber do banco devolve vira uma lista pronta para a tela, a ordem
// da cobrança, a previsão de entradas e a mensagem do WhatsApp. O teste está em ferramentas/testar-cobrancas.mjs.
// Dinheiro aqui é sempre em CENTAVOS inteiros (o banco manda reais; veja `centavos` em formatos.js).
import { centavos, formatarReais } from "./formatos.js";

// Uma linha do banco → a conta que a tela usa. `previsto` = o dia em que o dinheiro devia entrar: o da entrega, se o pedido já foi entregue
// (a cliente paga o que falta na entrega), ou o prazo combinado, se ainda não foi.
export const prepararContas = (linhas) =>
  linhas.map((l) => ({
    id: l.id,
    dia: l.dia,
    produto: l.produto,
    quantidade: l.quantidade,
    valorTotal: centavos(l.valor_total),
    pago: centavos(l.pago),
    falta: centavos(l.falta),
    previsto: l.entregue_em ?? l.prazo_entrega,
    entregue: l.entregue_em != null,
    cliente: l.mae ?? l.cliente_avulsa ?? "Cliente sem cadastro",
    crianca: l.crianca ?? null,
    avulsa: l.cliente_avulsa != null, // o nome foi digitado na venda (o banco só aceita isso sem cliente cadastrada, então também não há telefone)
    telefone: l.telefone ?? "",
  }));

export const totalAReceber = (contas) => contas.reduce((soma, c) => soma + c.falta, 0);

const emDias = (iso) => Date.UTC(...iso.split("-").map((parte, i) => (i === 1 ? Number(parte) - 1 : Number(parte)))) / 86_400_000;

// Quantos dias faltam passar da data prevista até hoje: positivo = atrasado, 0 = é hoje, negativo = ainda no prazo. (Em UTC, para o horário de verão não contar dia a mais.)
export const diasDeAtraso = (previsto, hoje) => Math.round(emDias(hoje) - emDias(previsto));

// A ordem da cobrança: a que está esperando há mais tempo primeiro; empate, o pedido mais antigo; depois o id, para a ordem nunca mudar sozinha.
export const ordenarContas = (contas) =>
  [...contas].sort((a, b) => a.previsto.localeCompare(b.previsto) || a.dia.localeCompare(b.dia) || a.id.localeCompare(b.id));

// "2026-12-19" → "2027-01" (o mês seguinte, como texto aaaa-mm)
const mesSeguinte = (hoje) => {
  const [ano, mes] = hoje.split("-").map(Number);
  return mes === 12 ? `${ano + 1}-01` : `${ano}-${String(mes + 1).padStart(2, "0")}`;
};

// Quanto deve entrar, por faixa de data prevista. Atrasado = a data prevista já passou (ontem para trás); "Este mês" começa em hoje.
// As 4 faixas vêm sempre, na mesma ordem, mesmo vazias.
export function previsaoDeEntradas(contas, hoje) {
  const faixas = [
    { chave: "atrasado", rotulo: "Atrasado", total: 0, quantidade: 0 },
    { chave: "este_mes", rotulo: "Este mês", total: 0, quantidade: 0 },
    { chave: "proximo_mes", rotulo: "Próximo mês", total: 0, quantidade: 0 },
    { chave: "depois", rotulo: "Depois", total: 0, quantidade: 0 },
  ];
  for (const conta of contas) {
    const mes = conta.previsto.slice(0, 7);
    const faixa = conta.previsto < hoje ? 0 : mes === hoje.slice(0, 7) ? 1 : mes === mesSeguinte(hoje) ? 2 : 3;
    faixas[faixa].total += conta.falta;
    faixas[faixa].quantidade++;
  }
  return faixas;
}

// A mensagem que o botão Cobrar deixa pronta no WhatsApp (ela ainda confere, muda o que quiser e aperta enviar: o programa não envia nada).
// O espaço depois do "R$" que não quebra linha vira um espaço comum, para o texto ir limpo.
export const mensagemDeCobranca = ({ cliente, produto, falta }) =>
  `Olá, ${cliente.trim().split(/\s+/)[0]}! Tudo bem? Passando para lembrar que ainda falta ${formatarReais(falta).replace(/\u00a0/g, " ")} do pedido "${produto}". Quando puder, me avise para combinarmos o pagamento. Obrigada!`;
