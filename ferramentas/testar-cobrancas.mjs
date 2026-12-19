// Teste das contas a receber (src/js/cobrancas.js) e do link do WhatsApp com mensagem (src/js/formatos.js), sem navegador e sem banco.
// Uso, na pasta do projeto:   node ferramentas/testar-cobrancas.mjs
import assert from "node:assert/strict";
import { diasDeAtraso, mensagemDeCobranca, ordenarContas, prepararContas, previsaoDeEntradas, totalAReceber } from "../src/js/cobrancas.js";
import { linkDoWhatsApp } from "../src/js/formatos.js";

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

// Uma linha como a função contas_a_receber do banco devolve (dinheiro em reais).
const linha = (extra = {}) => ({
  id: "p1", dia: "2026-12-01", produto: "Vestido de festa", quantidade: 1, valor_total: 200, pago: 50, falta: 150,
  prazo_entrega: "2026-12-20", entregue_em: null, mae: "Ana Teste", telefone: "11999998888", crianca: "Bia", cliente_avulsa: null, ...extra,
});

cenario("prepararContas: reais viram centavos, a data prevista é a da entrega (se já entregue) ou o prazo combinado", () => {
  const [a, b] = prepararContas([linha(), linha({ id: "p2", entregue_em: "2026-12-10", prazo_entrega: "2026-12-30", falta: 0.1, pago: 199.9 })]);
  assert.deepEqual(a, { id: "p1", dia: "2026-12-01", produto: "Vestido de festa", quantidade: 1, valorTotal: 20000, pago: 5000, falta: 15000, previsto: "2026-12-20", entregue: false, cliente: "Ana Teste", crianca: "Bia", avulsa: false, telefone: "11999998888" });
  assert.equal(b.previsto, "2026-12-10");
  assert.equal(b.entregue, true);
  assert.equal(b.falta, 10);
});

cenario("prepararContas: quem não tem cadastro aparece com o nome digitado, sem telefone e sem criança; o pedido da própria cliente não tem criança", () => {
  const [avulsa, propria, semNada] = prepararContas([
    linha({ mae: null, crianca: null, telefone: null, cliente_avulsa: "Dona Rita" }),
    linha({ crianca: null }),
    linha({ mae: null, crianca: null, telefone: null, cliente_avulsa: null }),
  ]);
  assert.equal(avulsa.cliente, "Dona Rita");
  assert.equal(avulsa.avulsa, true);
  assert.equal(avulsa.crianca, null);
  assert.equal(avulsa.telefone, "");
  assert.equal(propria.crianca, null);
  assert.equal(propria.avulsa, false);
  assert.equal(semNada.cliente, "Cliente sem cadastro");
});

cenario("totalAReceber: soma em centavos, sem erro de ponto flutuante", () => {
  const contas = prepararContas([linha({ falta: 0.1 }), linha({ id: "p2", falta: 0.2 }), linha({ id: "p3", falta: 59.7 })]);
  assert.equal(totalAReceber(contas), 6000);
  assert.equal(totalAReceber([]), 0);
});

cenario("diasDeAtraso: positivo = atrasado, 0 = hoje, negativo = ainda no prazo (vira de mês e de ano)", () => {
  assert.equal(diasDeAtraso("2026-12-15", "2026-12-19"), 4);
  assert.equal(diasDeAtraso("2026-12-19", "2026-12-19"), 0);
  assert.equal(diasDeAtraso("2026-12-25", "2026-12-19"), -6);
  assert.equal(diasDeAtraso("2026-12-30", "2027-01-02"), 3);
  assert.equal(diasDeAtraso("2026-02-27", "2026-03-01"), 2);
  assert.equal(diasDeAtraso("2028-02-28", "2028-03-01"), 2); // ano bissexto
});

cenario("ordenarContas: a mais atrasada primeiro; empate pelo dia do pedido, depois pelo id; não mexe na lista original", () => {
  const contas = prepararContas([
    linha({ id: "c", prazo_entrega: "2026-12-30" }),
    linha({ id: "b", prazo_entrega: "2026-12-10", dia: "2026-12-05" }),
    linha({ id: "a", prazo_entrega: "2026-12-10", dia: "2026-12-02" }),
    linha({ id: "d", prazo_entrega: "2026-12-30", entregue_em: "2026-11-20" }), // já entregue: conta pelo dia da entrega
    linha({ id: "e", prazo_entrega: "2026-12-10", dia: "2026-12-02" }),
  ]);
  const antes = contas.map((c) => c.id).join("");
  assert.equal(ordenarContas(contas).map((c) => c.id).join(""), "daebc");
  assert.equal(contas.map((c) => c.id).join(""), antes);
});

cenario("previsaoDeEntradas: as 4 faixas, sempre na mesma ordem, com a soma e a quantidade de cada uma", () => {
  const contas = prepararContas([
    linha({ id: "1", falta: 10, prazo_entrega: "2026-12-18" }), // ontem: atrasado
    linha({ id: "2", falta: 20, prazo_entrega: "2026-11-02" }), // atrasado
    linha({ id: "3", falta: 5, prazo_entrega: "2026-12-19" }), // hoje: este mês (não está atrasado)
    linha({ id: "4", falta: 7, prazo_entrega: "2026-12-31" }), // este mês
    linha({ id: "5", falta: 100, prazo_entrega: "2027-01-01" }), // mês que vem (vira o ano)
    linha({ id: "6", falta: 1.5, prazo_entrega: "2027-01-31" }), // mês que vem
    linha({ id: "7", falta: 40, prazo_entrega: "2027-02-01" }), // depois
    linha({ id: "8", falta: 3, prazo_entrega: "2026-12-25", entregue_em: "2026-12-01" }), // já entregue e sem pagar: atrasado
  ]);
  assert.deepEqual(previsaoDeEntradas(contas, "2026-12-19"), [
    { chave: "atrasado", rotulo: "Atrasado", total: 3300, quantidade: 3 },
    { chave: "este_mes", rotulo: "Este mês", total: 1200, quantidade: 2 },
    { chave: "proximo_mes", rotulo: "Próximo mês", total: 10150, quantidade: 2 },
    { chave: "depois", rotulo: "Depois", total: 4000, quantidade: 1 },
  ]);
});

cenario("previsaoDeEntradas: sem contas, as 4 faixas vêm zeradas; fora de dezembro o 'próximo mês' é o mês seguinte", () => {
  assert.deepEqual(previsaoDeEntradas([], "2026-12-19").map((f) => [f.chave, f.total, f.quantidade]), [["atrasado", 0, 0], ["este_mes", 0, 0], ["proximo_mes", 0, 0], ["depois", 0, 0]]);
  const contas = prepararContas([linha({ falta: 10, prazo_entrega: "2026-07-25" }), linha({ id: "2", falta: 20, prazo_entrega: "2026-08-31" }), linha({ id: "3", falta: 30, prazo_entrega: "2026-09-01" })]);
  assert.deepEqual(previsaoDeEntradas(contas, "2026-07-19").map((f) => f.total), [0, 1000, 2000, 3000]);
});

cenario("mensagemDeCobranca: primeiro nome, o produto e o quanto falta, com espaço comum (sem o espaço que não quebra linha do R$)", () => {
  const texto = mensagemDeCobranca({ cliente: "Ana Teste Souza", produto: "Vestido de festa", falta: 15000 });
  assert.equal(texto, 'Olá, Ana! Tudo bem? Passando para lembrar que ainda falta R$ 150,00 do pedido "Vestido de festa". Quando puder, me avise para combinarmos o pagamento. Obrigada!');
  assert.ok(!texto.includes("\u00a0"));
  assert.ok(mensagemDeCobranca({ cliente: "  Maria  ", produto: "Laço", falta: 1250 }).startsWith("Olá, Maria! "));
});

cenario("linkDoWhatsApp: sem mensagem é o de sempre; com mensagem leva o texto codificado (acento, aspas, espaço, &, ? e / não quebram o endereço)", () => {
  assert.equal(linkDoWhatsApp("11999998888"), "https://wa.me/5511999998888");
  assert.equal(linkDoWhatsApp("123"), null);
  assert.equal(linkDoWhatsApp("123", "oi"), null);
  const url = linkDoWhatsApp("11999998888", 'Olá "Ana" & Cia? 50/50');
  assert.equal(url, "https://wa.me/5511999998888?text=Ol%C3%A1%20%22Ana%22%20%26%20Cia%3F%2050%2F50");
  assert.ok(!url.slice("https://wa.me/".length).includes("/")); // o escopo do programa só abre https://wa.me/*: sem barra solta
  assert.equal(linkDoWhatsApp("11999998888", ""), "https://wa.me/5511999998888");
});

console.log(`\n${passaram} cenários, todos os cenários passaram.`);
