// Teste do src/js/roupas.js (a lista de "Tipo de roupas": criar, editar e não perder medida), sem navegador e sem banco.
// Uso, na pasta do projeto:   node ferramentas/testar-roupas.mjs
// Termina com "todos os cenários passaram" (código 0). Se algum falhar, mostra qual e termina com erro (código 1).
// Prova a LÓGICA (as regras de criar e editar e a "junta" que devolve o que a tela não conhece). As telas são conferidas à parte.
import assert from "node:assert/strict";
import {
  ROUPAS_PADRAO, lerLista, gruposEmOrdem, tituloDoGrupo, aplicarRoupa, juntarDesconhecidas, temDesconhecidas, temMedidasDesconhecidas, textoComparavel,
  pecasVisiveis, medidasVisiveis, ocultarRoupa, temForaDaTela, pedidosQueUsam, fraseDePedidosEmAndamento, gruposSoDeEscondidas,
} from "../src/js/roupas.js";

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

const CODIGO = /^[a-z][a-z0-9]{5}$/; // o formato do código gerado para roupa e medida novas
const ids = (lista) => lista.pecas.map((p) => p.id);
const chaves = (lista, grupo) => lista.grupos[grupo].map(([chave]) => chave);
const nomes = (lista, grupo) => lista.grupos[grupo].map(([, nome]) => nome);
const peca = (lista, id) => lista.pecas.find((p) => p.id === id);
const nova = (nome) => ({ chave: null, nome }); // uma linha de medida nova, como a janela manda

// ---------------------------------------------------------------------------------------------------------------------
// A lista padrão (as 5 roupas de antes): os códigos NÃO podem mudar, senão as medidas já gravadas deixam de aparecer.
// ---------------------------------------------------------------------------------------------------------------------

cenario("a lista padrão tem as 5 roupas de antes, na mesma ordem, com Vestido e Saia só para menina", () => {
  assert.deepEqual(ids(ROUPAS_PADRAO), ["vestido", "blusa", "calca", "short", "saia"]);
  assert.deepEqual(ROUPAS_PADRAO.pecas.map((p) => p.nome), ["Vestido", "Blusa", "Calça", "Short", "Saia"]);
  assert.deepEqual(ROUPAS_PADRAO.pecas.filter((p) => p.so === "menina").map((p) => p.id), ["vestido", "saia"]);
  assert.deepEqual(ROUPAS_PADRAO.pecas.map((p) => p.grupo), ["vestido", "blusa", "calca_short_saia", "calca_short_saia", "calca_short_saia"]);
});

cenario("a lista padrão tem os mesmos códigos e nomes de medida de antes", () => {
  assert.deepEqual(chaves(ROUPAS_PADRAO, "vestido"),
    ["busto", "cintura", "circ_braco", "tm_manga", "corpinho", "costas", "tm_saia", "quadril", "circ_pescoco", "punho"]);
  assert.deepEqual(chaves(ROUPAS_PADRAO, "blusa"),
    ["busto", "cintura", "circ_braco", "circ_pescoco", "tm_manga", "tm_blusa", "costas", "manga_longa", "punho"]);
  assert.deepEqual(chaves(ROUPAS_PADRAO, "calca_short_saia"),
    ["cintura", "quadril", "comprimento", "circ_coxa", "gancho_costa", "gancho_frente"]);
  assert.deepEqual(nomes(ROUPAS_PADRAO, "vestido"),
    ["Busto", "Cintura", "Circ braço", "Tm manga", "Corpinho", "Costas", "Tm saia", "Quadril", "Circ pescoço", "Punho"]);
  assert.deepEqual(nomes(ROUPAS_PADRAO, "calca_short_saia"),
    ["Cintura", "Quadril", "Comprimento", "Circ coxa", "Gancho costa", "Gancho frente"]);
});

cenario("lerLista: sem nada salvo (ou com algo estragado) vale a lista padrão, numa cópia", () => {
  for (const valor of [null, undefined, {}, "x", { pecas: "x", grupos: {} }, { pecas: [], grupos: [] }]) {
    assert.deepEqual(lerLista(valor), ROUPAS_PADRAO);
  }
  const copia = lerLista(null);
  copia.pecas[0].nome = "Mudado";
  copia.grupos.vestido.push(["x", "X"]);
  assert.equal(ROUPAS_PADRAO.pecas[0].nome, "Vestido");
  assert.equal(ROUPAS_PADRAO.grupos.vestido.length, 10);
});

cenario("lerLista: uma lista salva vem como está (numa cópia)", () => {
  const salva = { pecas: [{ id: "abc123", nome: "Bolsa", grupo: "abc123" }], grupos: { abc123: [["m00001", "Largura"]] } };
  const lida = lerLista(salva);
  assert.deepEqual(lida, salva);
  lida.pecas[0].nome = "Mudado";
  assert.equal(salva.pecas[0].nome, "Bolsa");
});

cenario("gruposEmOrdem: os grupos na ordem da primeira peça de cada um", () => {
  assert.deepEqual(gruposEmOrdem(ROUPAS_PADRAO), ["vestido", "blusa", "calca_short_saia"]);
});

cenario("tituloDoGrupo: só as peças marcadas; nenhuma marcada = todas", () => {
  assert.equal(tituloDoGrupo(ROUPAS_PADRAO, "calca_short_saia", ["calca", "short"]), "Calça / Short");
  assert.equal(tituloDoGrupo(ROUPAS_PADRAO, "calca_short_saia", []), "Calça / Short / Saia");
  assert.equal(tituloDoGrupo(ROUPAS_PADRAO, "vestido", ["vestido"]), "Vestido");
});

// ---------------------------------------------------------------------------------------------------------------------
// Criar
// ---------------------------------------------------------------------------------------------------------------------

cenario("criar: a roupa nova vai no fim, com nome limpo, código novo e as medidas não vazias", () => {
  const antes = lerLista(null);
  const copiaDeAntes = structuredClone(antes);
  const { lista, erro } = aplicarRoupa(antes, { id: null, nome: "  Bolsa ", medidas: [nova("Largura"), nova("  "), nova(" Altura")] });
  assert.equal(erro, undefined);
  assert.deepEqual(antes, copiaDeAntes); // a lista recebida não muda
  assert.equal(lista.pecas.length, 6);
  const bolsa = lista.pecas.at(-1);
  assert.equal(bolsa.nome, "Bolsa");
  assert.match(bolsa.id, CODIGO);
  assert.equal(bolsa.grupo, bolsa.id);
  assert.equal(bolsa.so, undefined); // roupa nova vale em todas as fichas
  assert.deepEqual(nomes(lista, bolsa.id), ["Largura", "Altura"]);
  const [c1, c2] = chaves(lista, bolsa.id);
  assert.match(c1, CODIGO);
  assert.match(c2, CODIGO);
  assert.notEqual(c1, c2);
  assert.deepEqual(gruposEmOrdem(lista), ["vestido", "blusa", "calca_short_saia", bolsa.id]);
});

cenario("criar duas roupas seguidas dá códigos diferentes", () => {
  const um = aplicarRoupa(lerLista(null), { id: null, nome: "Bolsa", medidas: [nova("Largura")] }).lista;
  const dois = aplicarRoupa(um, { id: null, nome: "Avental", medidas: [nova("Largura")] }).lista;
  assert.notEqual(dois.pecas[5].id, dois.pecas[6].id);
  assert.equal(dois.pecas.length, 7);
});

cenario("criar: os erros apontam o campo certo", () => {
  const base = lerLista(null);
  const tentar = (nome, medidas = [nova("Largura")]) => aplicarRoupa(base, { id: null, nome, medidas });
  assert.deepEqual(tentar("   "), { erro: "Digite o nome da roupa.", campo: "nome" });
  assert.deepEqual(tentar("x".repeat(41)), { erro: "O nome da roupa pode ter até 40 letras.", campo: "nome" });
  assert.equal(tentar("x".repeat(40)).erro, undefined);
  assert.deepEqual(tentar("calca"), { erro: "Já existe uma roupa com o nome calca.", campo: "nome" });
  assert.deepEqual(tentar("CALÇA "), { erro: "Já existe uma roupa com o nome CALÇA.", campo: "nome" });
  assert.deepEqual(tentar("Bolsa", [nova(""), nova("  ")]), { erro: "Coloque pelo menos uma medida.", campo: 0 });
  assert.deepEqual(tentar("Bolsa", []), { erro: "Coloque pelo menos uma medida.", campo: 0 });
  assert.deepEqual(tentar("Bolsa", [nova("Largura"), nova("y".repeat(41))]), { erro: "O nome de cada medida pode ter até 40 letras.", campo: 1 });
  assert.deepEqual(tentar("Bolsa", [nova("Altura"), nova(""), nova("altura ")]), { erro: "Esta roupa já tem uma medida chamada altura.", campo: 2 });
  assert.deepEqual(tentar("Bolsa", [nova("Altúra"), nova("ALTURA")]), { erro: "Esta roupa já tem uma medida chamada ALTURA.", campo: 1 });
});

// ---------------------------------------------------------------------------------------------------------------------
// Editar
// ---------------------------------------------------------------------------------------------------------------------

cenario("editar Blusa: renomeia a roupa e uma medida, acrescenta outra e nenhuma medida some", () => {
  const medidas = chaves(ROUPAS_PADRAO, "blusa")
    .filter((chave) => chave !== "busto") // a janela não mandou o busto: mesmo assim ele não pode sumir
    .map((chave) => ({ chave, nome: chave === "tm_manga" ? "  Tamanho da manga " : ROUPAS_PADRAO.grupos.blusa.find(([c]) => c === chave)[1] }));
  const { lista, erro } = aplicarRoupa(lerLista(null), { id: "blusa", nome: "Camisa", medidas: [...medidas, nova("Ombro")] });
  assert.equal(erro, undefined);
  assert.deepEqual(peca(lista, "blusa"), { id: "blusa", nome: "Camisa", grupo: "blusa" });
  const grupo = lista.grupos.blusa;
  assert.deepEqual(grupo.slice(0, 9).map(([c]) => c), chaves(ROUPAS_PADRAO, "blusa")); // as de antes, na ordem de antes
  assert.deepEqual(grupo.find(([c]) => c === "busto"), ["busto", "Busto"]);
  assert.deepEqual(grupo.find(([c]) => c === "tm_manga"), ["tm_manga", "Tamanho da manga"]);
  assert.equal(grupo.length, 10);
  assert.equal(grupo[9][1], "Ombro");
  assert.match(grupo[9][0], CODIGO);
  assert.equal(lista.pecas.length, 5);
});

cenario("editar Vestido mantendo o nome não acusa nome repetido e continua só para menina", () => {
  const medidas = ROUPAS_PADRAO.grupos.vestido.map(([chave, nome]) => ({ chave, nome }));
  const { lista, erro } = aplicarRoupa(lerLista(null), { id: "vestido", nome: "vestido", medidas });
  assert.equal(erro, undefined);
  assert.deepEqual(peca(lista, "vestido"), { id: "vestido", nome: "vestido", grupo: "vestido", so: "menina" });
});

cenario("editar Calça muda as medidas que Short e Saia também usam", () => {
  const medidas = ROUPAS_PADRAO.grupos.calca_short_saia.map(([chave, nome]) => ({ chave, nome }));
  const { lista } = aplicarRoupa(lerLista(null), { id: "calca", nome: "Calça", medidas: [...medidas, nova("Barra")] });
  assert.equal(lista.grupos.calca_short_saia.at(-1)[1], "Barra");
  assert.equal(peca(lista, "short").grupo, "calca_short_saia");
  assert.equal(peca(lista, "saia").grupo, "calca_short_saia");
});

cenario("editar: renomear Calça muda o título do grupo", () => {
  const medidas = ROUPAS_PADRAO.grupos.calca_short_saia.map(([chave, nome]) => ({ chave, nome }));
  const { lista } = aplicarRoupa(lerLista(null), { id: "calca", nome: "Calça comprida", medidas });
  assert.equal(tituloDoGrupo(lista, "calca_short_saia", ["calca", "short"]), "Calça comprida / Short");
});

cenario("editar: os erros", () => {
  const base = lerLista(null);
  const medidas = ROUPAS_PADRAO.grupos.blusa.map(([chave, nome]) => ({ chave, nome }));
  medidas[2] = { chave: "circ_braco", nome: "  " };
  assert.deepEqual(aplicarRoupa(base, { id: "blusa", nome: "Blusa", medidas }), { erro: "Toda medida que já existe precisa de um nome.", campo: 2 });
  assert.deepEqual(aplicarRoupa(base, { id: "nao-existe", nome: "Blusa", medidas: [nova("X")] }), { erro: "Esta roupa não foi encontrada." });
  assert.deepEqual(aplicarRoupa(base, { id: "blusa", nome: "Saia", medidas: [] }), { erro: "Já existe uma roupa com o nome Saia.", campo: "nome" });
  const repetida = [...ROUPAS_PADRAO.grupos.blusa.map(([chave, nome]) => ({ chave, nome })), nova("busto")];
  assert.deepEqual(aplicarRoupa(base, { id: "blusa", nome: "Blusa", medidas: repetida }), { erro: "Esta roupa já tem uma medida chamada busto.", campo: 9 });
});

// ---------------------------------------------------------------------------------------------------------------------
// juntarDesconhecidas: o salvar da cliente devolve o que a tela não conhece (lista que não carregou ou ficou velha)
// ---------------------------------------------------------------------------------------------------------------------

const P = lerLista(null);

cenario("junta: grupo e peça que a lista não conhece voltam do banco", () => {
  const original = { pecas: ["blusa", "x12345"], blusa: { busto: 50 }, x12345: { m00001: 10 } };
  const lidas = { pecas: ["blusa"], blusa: { busto: 51 } };
  assert.deepEqual(juntarDesconhecidas(original, lidas, P, new Set(["blusa"])),
    { pecas: ["blusa", "x12345"], blusa: { busto: 51 }, x12345: { m00001: 10 } });
});

cenario("junta: grupo desconhecido volta mesmo quando a tela leu {}", () => {
  const original = { pecas: ["x12345"], x12345: { m00001: 10 } };
  assert.deepEqual(juntarDesconhecidas(original, {}, P, new Set()), { pecas: ["x12345"], x12345: { m00001: 10 } });
});

cenario("junta: medida desconhecida de um grupo à vista volta junto com o que a tela leu", () => {
  const original = { pecas: ["blusa"], blusa: { busto: 50, ombro9: 40 } };
  const lidas = { pecas: ["blusa"], blusa: { busto: 50 } };
  assert.deepEqual(juntarDesconhecidas(original, lidas, P, new Set(["blusa"])), { pecas: ["blusa"], blusa: { ombro9: 40, busto: 50 } });
});

cenario("junta: grupo conhecido escondido (ela confirmou apagar) não devolve nada", () => {
  const original = { pecas: ["blusa", "calca"], blusa: { busto: 50, ombro9: 40 }, calca_short_saia: { cintura: 60 } };
  const lidas = { pecas: ["calca"], calca_short_saia: { cintura: 60 } };
  assert.deepEqual(juntarDesconhecidas(original, lidas, P, new Set(["calca_short_saia"])), lidas);
});

cenario("junta: medida conhecida que ela apagou na tela não volta", () => {
  const original = { pecas: ["blusa"], blusa: { busto: 50, cintura: 48 } };
  const lidas = { pecas: ["blusa"], blusa: { cintura: 48 } };
  assert.deepEqual(juntarDesconhecidas(original, lidas, P, new Set(["blusa"])), lidas);
});

cenario("junta: sem nada desconhecido o resultado é o que a tela leu", () => {
  const original = { pecas: ["vestido"], vestido: { busto: 52.5 } };
  const lidas = { pecas: ["vestido"], vestido: { busto: 53 } };
  assert.deepEqual(juntarDesconhecidas(original, lidas, P, new Set(["vestido"])), lidas);
  assert.deepEqual(juntarDesconhecidas({}, {}, P, new Set()), {});
  assert.deepEqual(juntarDesconhecidas(null, {}, P, new Set()), {});
  assert.deepEqual(juntarDesconhecidas(undefined, lidas, P, new Set(["vestido"])), lidas);
});

// ---------------------------------------------------------------------------------------------------------------------
// temDesconhecidas: o aviso "Apagar medidas que ficaram de fora?" também vale para o que a tela não mostra
// ---------------------------------------------------------------------------------------------------------------------

cenario("temDesconhecidas: só medidas do banco que a lista não conhece contam", () => {
  assert.equal(temDesconhecidas({ blusa: { ombro9: 40 } }, P, "blusa"), true);
  assert.equal(temDesconhecidas({ blusa: { busto: 50 } }, P, "blusa"), false); // conhecida: a tela mostra no campo
  assert.equal(temDesconhecidas({}, P, "blusa"), false);
  assert.equal(temDesconhecidas(null, P, "blusa"), false);
});

// ---------------------------------------------------------------------------------------------------------------------
// textoComparavel: "as medidas mudaram?" não pode depender da ordem das chaves (que muda quando a lista chega depois)
// ---------------------------------------------------------------------------------------------------------------------

cenario("textoComparavel: mesma medida em outra ordem é igual; valor diferente é diferente", () => {
  const a = { pecas: ["blusa", "x12345"], blusa: { ombro9: 40, busto: 50 }, x12345: { m00001: 30 } };
  const b = { x12345: { m00001: 30 }, blusa: { busto: 50, ombro9: 40 }, pecas: ["x12345", "blusa"] };
  assert.equal(textoComparavel(a), textoComparavel(b));
  assert.notEqual(textoComparavel(a), textoComparavel({ ...b, blusa: { busto: 50.5, ombro9: 40 } }));
  assert.notEqual(textoComparavel(a), textoComparavel({ ...b, pecas: ["blusa"] }));
  assert.equal(textoComparavel({}), "{}");
});

// ---------------------------------------------------------------------------------------------------------------------
// Achados da revisão final
// ---------------------------------------------------------------------------------------------------------------------

cenario("junta: caixinha marcada cujas únicas medidas a tela não conhece continua marcada (a peça não some)", () => {
  // a tela leu a Blusa marcada mas sem nenhuma medida conhecida preenchida; o banco tem só uma medida que esta lista não conhece
  const original = { pecas: ["blusa"], blusa: { ombro9: 40 } };
  assert.deepEqual(juntarDesconhecidas(original, { pecas: ["blusa"] }, P, new Set(["blusa"])), { pecas: ["blusa"], blusa: { ombro9: 40 } });
  // caixinha marcada sem NENHUMA medida (nem do banco) continua não guardando nada
  assert.deepEqual(juntarDesconhecidas({}, { pecas: ["vestido"] }, P, new Set(["vestido"])), {});
  // com original que não é objeto, a peça sem medida também não vai para o banco
  assert.deepEqual(juntarDesconhecidas(null, { pecas: ["vestido"] }, P, new Set(["vestido"])), {});
});

cenario("temMedidasDesconhecidas: grupo ou medida que a lista não conhece, em qualquer lugar das medidas", () => {
  assert.equal(temMedidasDesconhecidas({ pecas: ["blusa"], blusa: { busto: 50 } }, P), false);
  assert.equal(temMedidasDesconhecidas({ pecas: ["blusa"], blusa: { busto: 50, ombro9: 40 } }, P), true); // medida nova num grupo conhecido
  assert.equal(temMedidasDesconhecidas({ pecas: ["x12345"], x12345: { m00001: 10 } }, P), true); // grupo novo
  assert.equal(temMedidasDesconhecidas({ pecas: ["x12345"], x12345: {} }, P), false); // grupo desconhecido vazio: nada a mostrar
  assert.equal(temMedidasDesconhecidas({}, P), false);
  assert.equal(temMedidasDesconhecidas(null, P), false);
});

// ---------------------------------------------------------------------------------------------------------------------
// Remover = esconder (adendo do Johan): roupa com `oculta: true`, medida com um 3º item `true`; nada é apagado
// ---------------------------------------------------------------------------------------------------------------------

const comShortEscondida = () => ocultarRoupa(lerLista(null), "short").lista;

cenario("esconder roupa: sai das caixinhas e dos títulos, mas o grupo dela continua valendo para as outras", () => {
  const lista = comShortEscondida();
  assert.deepEqual(pecasVisiveis(lista).map((p) => p.id), ["vestido", "blusa", "calca", "saia"]);
  assert.equal(tituloDoGrupo(lista, "calca_short_saia", []), "Calça / Saia");
  assert.deepEqual(gruposEmOrdem(lista), ["vestido", "blusa", "calca_short_saia"]);
  assert.equal(lista.pecas.find((p) => p.id === "short").oculta, true); // continua na lista (nada é apagado)
  assert.equal(lista.grupos.calca_short_saia.length, 6);
});

cenario("esconder a última roupa de um grupo esconde o grupo; esconder todas as roupas não pode", () => {
  let lista = lerLista(null);
  for (const id of ["calca", "short", "saia"]) lista = ocultarRoupa(lista, id).lista;
  assert.deepEqual(gruposEmOrdem(lista), ["vestido", "blusa"]);
  assert.deepEqual(ocultarRoupa(lista, "vestido").lista.pecas.filter((p) => !p.oculta).map((p) => p.id), ["blusa"]);
  const quase = ocultarRoupa(ocultarRoupa(lista, "vestido").lista, "blusa");
  assert.deepEqual(quase, { erro: "Não dá para remover a última roupa." });
  assert.deepEqual(ocultarRoupa(lerLista(null), "nao-existe"), { erro: "Esta roupa não foi encontrada." });
  assert.deepEqual(ocultarRoupa(comShortEscondida(), "short"), { erro: "Esta roupa não foi encontrada." }); // já escondida
});

cenario("roupa escondida não pode ser editada, e o nome dela pode ser usado de novo", () => {
  const lista = comShortEscondida();
  assert.deepEqual(aplicarRoupa(lista, { id: "short", nome: "Short", medidas: [] }), { erro: "Esta roupa não foi encontrada." });
  const criada = aplicarRoupa(lista, { id: null, nome: "short", medidas: [nova("Largura")] });
  assert.equal(criada.erro, undefined);
  assert.equal(criada.lista.pecas.at(-1).nome, "short");
});

cenario("esconder medida: continua na lista (com o 3º item), sai das medidas à vista, a ordem não muda", () => {
  const base = lerLista(null);
  const completa = ROUPAS_PADRAO.grupos.blusa.map(([chave, nome]) => ({ chave, nome }));
  const r = aplicarRoupa(base, { id: "blusa", nome: "Blusa", medidas: completa.filter((m) => m.chave !== "punho"), remover: ["punho"] });
  assert.equal(r.erro, undefined);
  const grupo = r.lista.grupos.blusa;
  assert.deepEqual(grupo.map(([chave]) => chave), ROUPAS_PADRAO.grupos.blusa.map(([chave]) => chave)); // mesma ordem, nada apagado
  assert.deepEqual(grupo.at(-1), ["punho", "Punho", true]);
  assert.equal(medidasVisiveis(r.lista, "blusa").length, 8);
  assert.deepEqual(base.grupos.blusa.at(-1), ["punho", "Punho"]); // a lista recebida não mudou
});

cenario("esconder medida: não pode esconder todas; nome igual ao de uma escondida pode ser usado", () => {
  const base = lerLista(null);
  const todas = ROUPAS_PADRAO.grupos.blusa.map(([chave]) => chave);
  assert.deepEqual(aplicarRoupa(base, { id: "blusa", nome: "Blusa", medidas: [], remover: todas }), { erro: "Coloque pelo menos uma medida.", campo: 0 });
  const escondida = aplicarRoupa(base, { id: "blusa", nome: "Blusa", medidas: [], remover: ["punho"] }).lista;
  const de_novo = aplicarRoupa(escondida, { id: "blusa", nome: "Blusa", medidas: [nova("punho")] });
  assert.equal(de_novo.erro, undefined);
  assert.equal(medidasVisiveis(de_novo.lista, "blusa").length, 9); // 8 antigas à vista + a nova
  // uma medida já escondida continua escondida quando se edita outra coisa
  assert.equal(de_novo.lista.grupos.blusa.find(([chave]) => chave === "punho")[2], true);
});

cenario("junta: o que está escondido volta do banco como estava (medida, grupo inteiro e caixinha)", () => {
  const lista = ocultarRoupa(lerLista(null), "short").lista;
  lista.grupos.blusa[8] = ["punho", "Punho", true]; // Punho da Blusa escondido
  const original = { pecas: ["blusa", "short"], blusa: { busto: 50, punho: 12 }, calca_short_saia: { cintura: 60 } };
  const lidas = { pecas: ["blusa"], blusa: { busto: 51 } };
  assert.deepEqual(juntarDesconhecidas(original, lidas, lista, new Set(["blusa"])),
    { pecas: ["blusa", "short"], blusa: { busto: 51, punho: 12 }, calca_short_saia: { cintura: 60 } });
  // grupo inteiro escondido (todas as roupas dele) volta mesmo que a tela leu {}
  let tudo = lerLista(null);
  for (const id of ["calca", "short", "saia"]) tudo = ocultarRoupa(tudo, id).lista;
  assert.deepEqual(juntarDesconhecidas({ pecas: ["calca"], calca_short_saia: { cintura: 60 } }, {}, tudo, new Set()),
    { pecas: ["calca"], calca_short_saia: { cintura: 60 } });
  // caixinha desmarcada de um grupo à vista (a confirmação já foi feita): as medidas escondidas dele também se vão
  assert.deepEqual(juntarDesconhecidas({ pecas: ["blusa"], blusa: { punho: 12 } }, {}, lista, new Set()), {});
});

cenario("temForaDaTela conta medida escondida e desconhecida; temDesconhecidas e o aviso da leitura só a desconhecida", () => {
  const lista = lerLista(null);
  lista.grupos.blusa[8] = ["punho", "Punho", true];
  assert.equal(temForaDaTela({ blusa: { punho: 12 } }, lista, "blusa"), true);
  assert.equal(temForaDaTela({ blusa: { ombro9: 1 } }, lista, "blusa"), true);
  assert.equal(temForaDaTela({ blusa: { busto: 50 } }, lista, "blusa"), false);
  assert.equal(temDesconhecidas({ blusa: { punho: 12 } }, lista, "blusa"), false); // escondida é conhecida
  assert.equal(temMedidasDesconhecidas({ pecas: ["blusa"], blusa: { punho: 12 } }, lista), false);
  const escondida = ocultarRoupa(lerLista(null), "short").lista;
  assert.equal(temMedidasDesconhecidas({ pecas: ["short"], calca_short_saia: { cintura: 60 } }, escondida), false);
});

cenario("pedidosQueUsam: pedido em andamento cuja criança (ou a cliente, no pedido dela) tem a roupa marcada", () => {
  const pedidos = [
    { produto: "Vestido azul", crianca_id: "c1", criancas: { nome: "Bia", medidas: { pecas: ["vestido", "calca"] } }, maes: { nome: "Ana", medidas: { pecas: ["short"] } } },
    { produto: "Short", crianca_id: "c2", criancas: { nome: "Caio", medidas: { pecas: ["blusa"] } }, maes: { nome: "Ana", medidas: { pecas: ["short"] } } },
    { produto: "Vestido da mãe", crianca_id: null, criancas: null, maes: { nome: "Carla", medidas: { pecas: ["short", "saia"] } } },
    { produto: "Sem ficha", crianca_id: "c3", criancas: { nome: "Duda", medidas: {} }, maes: { nome: "Eva", medidas: {} } },
  ];
  assert.deepEqual(pedidosQueUsam(pedidos, ["short"]), [{ quem: "Carla", produto: "Vestido da mãe" }]); // a mãe da Caio tem short, mas o pedido é do Caio
  assert.deepEqual(pedidosQueUsam(pedidos, ["calca", "blusa"]), [{ quem: "Bia", produto: "Vestido azul" }, { quem: "Caio", produto: "Short" }]);
  assert.deepEqual(pedidosQueUsam(pedidos, ["touca"]), []);
  assert.deepEqual(pedidosQueUsam([], ["short"]), []);
});

cenario("fraseDePedidosEmAndamento: um pedido, vários pedidos (mostra 5 e conta o resto), roupa e medida", () => {
  assert.equal(fraseDePedidosEmAndamento([{ quem: "Bia", produto: "Vestido azul" }], "roupa"),
    "Não dá para remover esta roupa agora: há um pedido em andamento que usa esta roupa: Bia (Vestido azul). Termine ou entregue esse pedido e tente de novo.");
  const sete = Array.from({ length: 7 }, (_, i) => ({ quem: `C${i}`, produto: "X" }));
  const frase = fraseDePedidosEmAndamento(sete, "medida");
  assert.ok(frase.startsWith("Não dá para remover esta medida agora: há pedidos em andamento que usam as medidas desta roupa: C0 (X), C1 (X), C2 (X), C3 (X), C4 (X) e mais 2."), frase);
  assert.ok(frase.endsWith("Termine ou entregue esses pedidos e tente de novo."));
});

cenario("gruposSoDeEscondidas: grupo cujas únicas roupas marcadas estão escondidas (não pergunta, não mostra, não apaga)", () => {
  const lista = comShortEscondida();
  assert.deepEqual([...gruposSoDeEscondidas({ pecas: ["short"], calca_short_saia: { cintura: 55 } }, lista)], ["calca_short_saia"]);
  assert.deepEqual([...gruposSoDeEscondidas({ pecas: ["short", "calca"], calca_short_saia: { cintura: 55 } }, lista)], []); // Calça à vista também marcada
  assert.deepEqual([...gruposSoDeEscondidas({ pecas: ["blusa"], blusa: { busto: 50 } }, lista)], []);
  assert.deepEqual([...gruposSoDeEscondidas({}, lista)], []);
  assert.deepEqual([...gruposSoDeEscondidas(null, lista)], []);
  // e a junção devolve esse grupo inteiro mesmo que a tela não o mostre (ela não pode apagar o que a Short escondida ainda usa)
  assert.deepEqual(juntarDesconhecidas({ pecas: ["short"], calca_short_saia: { cintura: 55 } }, {}, lista, new Set()),
    { pecas: ["short"], calca_short_saia: { cintura: 55 } });
});

cenario("junta: desmarcar a roupa à vista e confirmar apaga o grupo e NÃO deixa a marca da roupa escondida solta", () => {
  const lista = comShortEscondida();
  const original = { pecas: ["calca", "short"], calca_short_saia: { cintura: 55 } };
  assert.deepEqual(juntarDesconhecidas(original, {}, lista, new Set()), {});
  const outra = juntarDesconhecidas({ ...original, pecas: ["blusa", "calca", "short"], blusa: { busto: 50 } }, { pecas: ["blusa"], blusa: { busto: 50 } }, lista, new Set(["blusa"]));
  assert.deepEqual(outra, { pecas: ["blusa"], blusa: { busto: 50 } });
});

console.log(`\n${passaram} cenários, todos os cenários passaram.`);
