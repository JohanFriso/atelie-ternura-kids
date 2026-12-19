// Teste das contas do Financeiro (src/js/financas.js): o resultado do mês e o eixo do gráfico, sem navegador e sem banco.
// Uso, na pasta do projeto:   node ferramentas/testar-financas.mjs
import assert from "node:assert/strict";
import { abreviacaoDoMes, eixoDoGrafico, nomeDoMes, resultadoDoMes, rotuloDoEixo } from "../src/js/financas.js";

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

cenario("resultadoDoMes: o banco manda reais; sai em centavos, com Saiu = materiais + despesas e Sobrou = Entrou − Saiu", () => {
  assert.deepEqual(resultadoDoMes({ entrou: 1250.5, materiais: 80.25, despesas: 450 }), {
    entrou: 125050, materiais: 8025, despesas: 45000, saiu: 53025, sobrou: 72025,
  });
});

cenario("resultadoDoMes: sem erro de ponto flutuante (0,1 + 0,2) e o que sai a mais que o que entra dá Sobrou negativo", () => {
  const r = resultadoDoMes({ entrou: 0.1, materiais: 0.2, despesas: 0.1 });
  assert.equal(r.saiu, 30);
  assert.equal(r.sobrou, -20);
  assert.deepEqual(resultadoDoMes({ entrou: 0, materiais: 0, despesas: 0 }), { entrou: 0, materiais: 0, despesas: 0, saiu: 0, sobrou: 0 });
});

cenario("nomeDoMes e abreviacaoDoMes: em português, pelo número do mês", () => {
  assert.equal(nomeDoMes("2026-12"), "dezembro de 2026");
  assert.equal(nomeDoMes("2027-03"), "março de 2027");
  assert.equal(abreviacaoDoMes("2026-12"), "dez");
  assert.equal(abreviacaoDoMes("2027-01"), "jan");
  assert.equal(abreviacaoDoMes("2026-09"), "set");
  assert.equal(abreviacaoDoMes("2026-12", true), "dez/26"); // com o ano (a virada de ano do gráfico)
  assert.equal(abreviacaoDoMes("2027-01", true), "jan/27");
  assert.equal(abreviacaoDoMes("2105-03", true), "mar/05");
});

cenario("eixoDoGrafico: o topo sempre cobre o maior valor e as marcas saem de 0 até o topo, a passos iguais, em reais redondos", () => {
  assert.deepEqual(eixoDoGrafico(45000), { topo: 60000, marcas: [0, 20000, 40000, 60000], compacto: false });
  assert.deepEqual(eixoDoGrafico(40000), { topo: 40000, marcas: [0, 10000, 20000, 30000, 40000], compacto: false });
  assert.deepEqual(eixoDoGrafico(100000), { topo: 100000, marcas: [0, 50000, 100000], compacto: false });
  assert.deepEqual(eixoDoGrafico(123456), { topo: 150000, marcas: [0, 50000, 100000, 150000], compacto: false });
});

cenario("eixoDoGrafico: valores pequenos não geram centavos nas marcas; sem movimento, o eixo vai até R$ 100", () => {
  assert.deepEqual(eixoDoGrafico(300), { topo: 300, marcas: [0, 100, 200, 300], compacto: false });
  assert.deepEqual(eixoDoGrafico(1), { topo: 100, marcas: [0, 100], compacto: false });
  assert.deepEqual(eixoDoGrafico(0), { topo: 10000, marcas: [0, 5000, 10000], compacto: false });
});

cenario("eixoDoGrafico: de R$ 10.000 para cima o eixo fica compacto (e as marcas são múltiplos de mil)", () => {
  const eixo = eixoDoGrafico(2_000_000);
  assert.deepEqual(eixo, { topo: 2_000_000, marcas: [0, 500_000, 1_000_000, 1_500_000, 2_000_000], compacto: true });
  assert.deepEqual(eixoDoGrafico(700_000), { topo: 800_000, marcas: [0, 200_000, 400_000, 600_000, 800_000], compacto: false });
  assert.equal(eixoDoGrafico(999_900).compacto, true); // o eixo chega a R$ 10.000: compacto
  assert.equal(eixoDoGrafico(1_000_100).compacto, true);
  for (const m of eixoDoGrafico(1_000_100).marcas) assert.equal(m % 100_000, 0);
});

cenario("rotuloDoEixo: por extenso abaixo de R$ 10.000, em mil no eixo compacto (um estilo só por eixo)", () => {
  assert.equal(rotuloDoEixo(0, false), "R$ 0");
  assert.equal(rotuloDoEixo(150000, false), "R$ 1.500");
  assert.equal(rotuloDoEixo(50000, false), "R$ 500");
  assert.equal(rotuloDoEixo(500_000, true), "5 mil");
  assert.equal(rotuloDoEixo(2_500_000, true), "25 mil");
  assert.equal(rotuloDoEixo(0, true), "0");
});

console.log(`\n${passaram} cenários, todos os cenários passaram.`);
