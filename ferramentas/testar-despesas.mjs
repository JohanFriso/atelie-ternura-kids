// Teste das contas das despesas avulsas (src/js/despesas.js), sem navegador e sem banco.
// Uso, na pasta do projeto:   node ferramentas/testar-despesas.mjs
import assert from "node:assert/strict";
import { CATEGORIAS, conferirDespesa, limitesDoMes, mesValido, totalDasDespesas } from "../src/js/despesas.js";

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

const boa = (extra = {}) => ({ data: "2026-12-05", categoria: "Aluguel", descricao: "  Aluguel de dezembro ", valor: "450,50", ...extra });

cenario("tudo certo: monta os dados para o banco (valor em reais, descrição sem os espaços das pontas)", () => {
  const { dados, erros } = conferirDespesa(boa());
  assert.equal(erros, null);
  assert.deepEqual(dados, { data: "2026-12-05", categoria: "Aluguel", descricao: "Aluguel de dezembro", valor: 450.5 });
});

cenario("a descrição é opcional: em branco vai como vazia (null); com mais de 200 letras é recusada (200 vale)", () => {
  assert.equal(conferirDespesa(boa({ descricao: "   " })).dados.descricao, null);
  assert.equal(conferirDespesa(boa({ descricao: "d".repeat(200) })).erros, null);
  assert.equal(conferirDespesa(boa({ descricao: "d".repeat(201) })).erros.descricao, "A descrição pode ter até 200 letras.");
});

cenario("a categoria é obrigatória (e tem até 60 letras)", () => {
  assert.equal(conferirDespesa(boa({ categoria: "" })).erros.categoria, "Escolha a categoria.");
  assert.equal(conferirDespesa(boa({ categoria: "c".repeat(60) })).erros, null);
  assert.equal(conferirDespesa(boa({ categoria: "c".repeat(61) })).erros.categoria, "A categoria pode ter até 60 letras.");
});

cenario("o valor é obrigatório e precisa ser maior que zero (e o texto errado diz o que fazer)", () => {
  assert.equal(conferirDespesa(boa({ valor: "" })).erros.valor, "Digite o valor.");
  assert.equal(conferirDespesa(boa({ valor: "0" })).erros.valor, "O valor precisa ser maior que zero.");
  assert.equal(conferirDespesa(boa({ valor: "abc" })).erros.valor, "Use só números e vírgula. Exemplo: 350,00.");
  assert.equal(conferirDespesa(boa({ valor: "0,01" })).dados.valor, 0.01);
});

cenario("a data é obrigatória e o ano tem 4 dígitos; data no futuro vale (conta de um boleto que ainda vai ser pago)", () => {
  assert.equal(conferirDespesa(boa({ data: "" })).erros.data, "Escolha a data.");
  assert.equal(conferirDespesa(boa({ data: "20261-12-05" })).erros.data, "Confira o ano da data.");
  assert.equal(conferirDespesa(boa({ data: "2099-01-01" })).erros, null);
});

cenario("os erros de vários campos aparecem juntos e não sai nenhum dado", () => {
  const { dados, erros } = conferirDespesa({ data: "", categoria: "", descricao: "", valor: "" });
  assert.equal(dados, null);
  assert.deepEqual(Object.keys(erros).sort(), ["categoria", "data", "valor"]);
});

cenario("limitesDoMes: primeiro e último dia (fevereiro de ano comum, bissexto e meses de 30 e 31 dias)", () => {
  assert.deepEqual(limitesDoMes("2026-12"), { de: "2026-12-01", ate: "2026-12-31" });
  assert.deepEqual(limitesDoMes("2027-02"), { de: "2027-02-01", ate: "2027-02-28" });
  assert.deepEqual(limitesDoMes("2028-02"), { de: "2028-02-01", ate: "2028-02-29" });
  assert.deepEqual(limitesDoMes("2026-11"), { de: "2026-11-01", ate: "2026-11-30" });
});

cenario("mesValido: só aceita aaaa-mm com mês de 01 a 12 e ano de 4 dígitos (de 1970 em diante)", () => {
  for (const bom of ["2026-12", "2026-01", "1970-06", "2099-11"]) assert.equal(mesValido(bom), true, bom);
  for (const ruim of ["", "2026-13", "2026-00", "10000-01", "0026-05", "2026-1", "2026", "abc"]) assert.equal(mesValido(ruim), false, ruim);
});

cenario("totalDasDespesas soma em centavos (sem erro de ponto flutuante) e vazio dá zero", () => {
  assert.equal(totalDasDespesas([{ valor: 0.1 }, { valor: "0.2" }, { valor: 450.5 }]), 45080);
  assert.equal(totalDasDespesas([]), 0);
});

cenario("a lista de categorias tem a opção Outras e nenhuma repetida", () => {
  assert.ok(CATEGORIAS.includes("Outras"));
  assert.equal(new Set(CATEGORIAS).size, CATEGORIAS.length);
});

console.log(`\n${passaram} cenários, todos os cenários passaram.`);
