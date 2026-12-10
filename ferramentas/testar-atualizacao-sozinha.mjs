// Teste do src/js/atualizacao.js (a atualização sozinha na primeira abertura do dia), sem navegador e sem Tauri.
// Monta uma página e um Tauri de mentira, importa o módulo de verdade (uma cópia nova a cada "abertura") e confere o que ele faz.
// Uso, na pasta do projeto:   node ferramentas/testar-atualizacao-sozinha.mjs
// Termina com "todos os cenários passaram" (código 0). Se algum falhar, mostra qual e termina com erro (código 1).
// Prova a LÓGICA (quando instala sozinho, quando só avisa, o que fica anotado). Não prova o instalador do Windows.
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { hoje } from "../src/js/formatos.js";

const MODULO = pathToFileURL(path.resolve(import.meta.dirname, "../src/js/atualizacao.js")).href;
const CHAVE_DO_DIA = "ternura-atualizacao-do-dia";
const CHAVE_DA_VERSAO = "ternura-versao-aberta";
const DIA_VELHO = "2000-01-01";

const agoraReal = Date.now.bind(Date);
const setTimeoutReal = globalThis.setTimeout; // o módulo recebe um setTimeout de mentira; o do teste é este
const esperar = (ms = 20) => new Promise((resolver) => setTimeoutReal(resolver, ms));
const poe = (nome, valor) => Object.defineProperty(globalThis, nome, { value: valor, configurable: true, writable: true });
console.warn = () => {}; // o módulo avisa no console quando a busca ou a instalação falham: aqui isso é esperado

let abertura = 0;
let passaram = 0;

// Uma "abertura do programa": monta o ambiente, importa o módulo (que já faz a busca ao abrir) e devolve o que dá para conferir.
//   armazem          o localStorage da abertura anterior, para encadear duas aberturas como o disco faz (sem ele, um vazio)
//   dia              o que já estava anotado como "dia da última busca de abertura que deu certo" (nada = nunca)
//   anterior         o que já estava anotado como "versão da última abertura" (nada = nunca)
//   versaoEmUso      a versão que o programa diz ser
//   versaoNova       a versão que o GitHub oferece quando checar() devolve true
//   demoraDaVersao   quantos ms o getVersion demora para responder (a busca pode acabar antes dele)
//   checar(n)        a resposta da n-ésima busca: true = há versão nova, false = não há; lançar erro = sem internet
//   instalar(n)      a n-ésima instalação: lançar erro = falhou
async function abrir({ armazem, dia, anterior, versaoEmUso = "0.2.2", versaoNova = "0.2.3", demoraDaVersao = 0, checar, instalar = () => {} }) {
  const guardado = armazem ?? new Map();
  if (dia) guardado.set(CHAVE_DO_DIA, dia);
  if (anterior) guardado.set(CHAVE_DA_VERSAO, anterior);
  const elemento = (hidden = false) => ({
    hidden,
    textContent: "",
    ouvintes: {},
    addEventListener(tipo, funcao) {
      this.ouvintes[tipo] = funcao;
    },
  });
  const el = { faixa: elemento(true), texto: elemento(), botoes: elemento(true), botao: elemento(), depois: elemento(), linha: elemento(true), procurar: elemento(), status: elemento() };
  const porSeletor = {
    "#atualizacao-aviso": el.faixa,
    "#atualizacao-texto": el.texto,
    "#atualizacao-botoes": el.botoes,
    "#atualizacao-botao": el.botao,
    "#atualizacao-depois": el.depois,
    "#atualizacao-linha": el.linha,
    "#atualizacao-procurar": el.procurar,
    "#atualizacao-status": el.status,
  };
  const janela = {
    ouvintes: {},
    addEventListener(tipo, funcao) {
      this.ouvintes[tipo] = funcao;
    },
  };
  const relogio = { agora: agoraReal() };
  const r = { el, janela, relogio, guardado, buscas: 0, instalacoes: 0, textosAoInstalar: [], textosNoMeio: [], temporizadores: [] };

  const nova = {
    version: versaoNova,
    async downloadAndInstall(aoAndar) {
      const n = ++r.instalacoes;
      r.textosAoInstalar.push(el.texto.textContent); // o que a faixa dizia no instante em que a instalação começou
      aoAndar({ event: "Started", data: { contentLength: 100 } });
      aoAndar({ event: "Progress", data: { chunkLength: 50 } });
      r.textosNoMeio.push(el.texto.textContent);
      aoAndar({ event: "Finished" });
      await instalar(n);
    },
  };
  janela.__TAURI__ = {
    updater: { check: async () => ((await checar(++r.buscas)) ? nova : null) },
    app: {
      getVersion: async () => {
        if (demoraDaVersao) await esperar(demoraDaVersao);
        return versaoEmUso;
      },
    },
  };
  poe("window", janela);
  poe("document", { querySelector: (seletor) => porSeletor[seletor], addEventListener() {}, hidden: false });
  poe("localStorage", {
    getItem: (chave) => guardado.get(chave) ?? null,
    setItem: (chave, valor) => guardado.set(chave, String(valor)),
    removeItem: (chave) => guardado.delete(chave),
  });
  poe("setInterval", () => 0);
  poe("setTimeout", (funcao, ms) => r.temporizadores.push({ funcao, ms }));
  Date.now = () => relogio.agora;

  await import(`${MODULO}?abertura=${++abertura}`);
  await esperar(20 + demoraDaVersao); // deixa a busca, a versão e a instalação de mentira terminarem
  return r;
}

async function cenario(nome, corpo) {
  try {
    await corpo();
  } catch (erro) {
    console.log(`FALHOU  ${nome}`);
    throw erro;
  }
  passaram++;
  console.log(`OK      ${nome}`);
}

await cenario("1ª abertura do dia com versão nova: instala sozinho, com a frase certa, e anota o dia", async () => {
  const r = await abrir({ dia: DIA_VELHO, anterior: "0.2.2", checar: () => true });
  assert.equal(r.instalacoes, 1);
  assert.equal(r.textosAoInstalar[0], "Versão nova (0.2.3): atualizando sozinho. Baixando a atualização…");
  assert.equal(r.textosNoMeio[0], "Versão nova (0.2.3): atualizando sozinho. Baixando a atualização… 50%");
  assert.equal(r.el.texto.textContent, "Versão nova (0.2.3): atualizando sozinho. Instalando… o programa vai fechar e abrir de novo sozinho.");
  assert.equal(r.el.botoes.hidden, true);
  assert.equal(r.guardado.get(CHAVE_DO_DIA), hoje());
  assert.equal(r.guardado.get(CHAVE_DA_VERSAO), "0.2.2"); // a versão em que o programa estava ao abrir (gravada na abertura, não na instalação)
});

await cenario("2ª abertura do mesmo dia com versão nova: só a faixa com o botão, não instala", async () => {
  const r = await abrir({ dia: hoje(), anterior: "0.2.2", checar: () => true });
  assert.equal(r.instalacoes, 0);
  assert.match(r.el.texto.textContent, /^Tem uma versão nova do programa \(0\.2\.3\)\./);
  assert.equal(r.el.faixa.hidden, false);
  assert.equal(r.el.botoes.hidden, false);
});

await cenario("1ª abertura do dia sem versão nova: marca o dia e não mostra nada", async () => {
  const r = await abrir({ dia: DIA_VELHO, anterior: "0.2.2", checar: () => false });
  assert.equal(r.instalacoes, 0);
  assert.equal(r.el.faixa.hidden, true);
  assert.equal(r.guardado.get(CHAVE_DO_DIA), hoje());
});

await cenario("1ª abertura do dia sem internet: não gasta o dia, não mostra nada e anota a versão do mesmo jeito", async () => {
  const r = await abrir({
    anterior: "0.2.2",
    checar: () => {
      throw new Error("sem internet");
    },
  });
  assert.equal(r.instalacoes, 0);
  assert.equal(r.el.faixa.hidden, true);
  assert.equal(r.guardado.has(CHAVE_DO_DIA), false);
  assert.equal(r.guardado.get(CHAVE_DA_VERSAO), "0.2.2");
});

await cenario("instalação sozinha que falha: faixa de erro, o dia fica gasto, e 'Tentar de novo' não leva a frase de 'sozinho'", async () => {
  const r = await abrir({
    dia: DIA_VELHO,
    anterior: "0.2.2",
    checar: () => true,
    instalar: (n) => {
      if (n === 1) throw new Error("falhou");
    },
  });
  assert.equal(r.instalacoes, 1);
  assert.match(r.el.texto.textContent, /^Não foi possível atualizar agora\./);
  assert.equal(r.el.botao.textContent, "Tentar de novo");
  assert.equal(r.el.botoes.hidden, false);
  assert.equal(r.guardado.get(CHAVE_DO_DIA), hoje()); // gasto ANTES de instalar: se o programa reabrir na versão velha, não entra em laço
  await r.el.botao.ouvintes.click({ type: "click" }); // ela aperta "Tentar de novo" (o clique chega com um objeto de evento)
  assert.equal(r.instalacoes, 2);
  assert.equal(r.textosAoInstalar[1], "Baixando a atualização…");
});

await cenario("reabrindo numa versão diferente da anotada na vez anterior: faixa 'foi atualizado' que some sozinha", async () => {
  const r = await abrir({ dia: hoje(), anterior: "0.2.2", versaoEmUso: "0.2.3", checar: () => false });
  assert.equal(r.el.texto.textContent, "O programa foi atualizado para a versão 0.2.3.");
  assert.equal(r.el.faixa.hidden, false);
  assert.equal(r.el.botoes.hidden, true);
  assert.equal(r.guardado.get(CHAVE_DA_VERSAO), "0.2.3"); // a anotação já passou a ser a versão nova
  assert.equal(r.temporizadores[0].ms, 15000);
  r.temporizadores[0].funcao(); // passaram os 15 segundos
  assert.equal(r.el.faixa.hidden, true);
});

await cenario("a faixa 'foi atualizado' não esconde uma faixa diferente que tomou o lugar", async () => {
  const r = await abrir({ dia: hoje(), anterior: "0.2.2", versaoEmUso: "0.2.3", checar: () => false });
  r.el.texto.textContent = "Tem uma versão nova do programa (0.2.4).";
  r.temporizadores[0].funcao();
  assert.equal(r.el.faixa.hidden, false);
});

await cenario("mesma versão da vez anterior: nada aparece", async () => {
  const r = await abrir({ dia: hoje(), anterior: "0.2.3", versaoEmUso: "0.2.3", checar: () => false });
  assert.equal(r.el.faixa.hidden, true);
  assert.equal(r.temporizadores.length, 0);
});

await cenario("nenhuma versão anotada (primeira abertura de quem já tem isto): nada aparece e a versão passa a ficar anotada", async () => {
  const r = await abrir({ dia: hoje(), versaoEmUso: "0.2.3", checar: () => false });
  assert.equal(r.el.faixa.hidden, true);
  assert.equal(r.guardado.get(CHAVE_DA_VERSAO), "0.2.3");
});

await cenario("atualizou e já há uma versão ainda mais nova: vale a faixa da versão nova", async () => {
  const r = await abrir({ dia: hoje(), anterior: "0.2.2", versaoEmUso: "0.2.3", versaoNova: "0.2.4", checar: () => true });
  assert.match(r.el.texto.textContent, /^Tem uma versão nova do programa \(0\.2\.4\)\./);
  assert.equal(r.el.botoes.hidden, false);
  r.temporizadores[0].funcao();
  assert.equal(r.el.faixa.hidden, false);
});

await cenario("a busca acaba ANTES de a versão responder e achou uma mais nova: o aviso 'foi atualizado' não toma o lugar dela", async () => {
  const r = await abrir({ dia: hoje(), anterior: "0.2.2", versaoEmUso: "0.2.3", versaoNova: "0.2.4", demoraDaVersao: 50, checar: () => true });
  assert.match(r.el.texto.textContent, /^Tem uma versão nova do programa \(0\.2\.4\)\./);
  assert.equal(r.temporizadores.length, 0); // o aviso nem chegou a aparecer
  assert.equal(r.guardado.get(CHAVE_DA_VERSAO), "0.2.3");
});

await cenario("cadeia completa: instala sozinho; ao reabrir na versão nova avisa; uma 3ª abertura no mesmo dia não repete", async () => {
  const a = await abrir({ dia: DIA_VELHO, anterior: "0.2.2", checar: () => true });
  assert.equal(a.instalacoes, 1);
  // aqui o programa fecha; o instalador o abre de novo, já na 0.2.3, com o mesmo armazenamento (o "disco")
  const b = await abrir({ armazem: a.guardado, versaoEmUso: "0.2.3", checar: () => false });
  assert.equal(b.instalacoes, 0);
  assert.equal(b.el.texto.textContent, "O programa foi atualizado para a versão 0.2.3.");
  const c = await abrir({ armazem: b.guardado, versaoEmUso: "0.2.3", checar: () => false });
  assert.equal(c.el.faixa.hidden, true);
});

await cenario("buscas de depois (ao voltar para a janela) nunca instalam sozinhas, mesmo com o dia ainda não gasto", async () => {
  const r = await abrir({
    dia: DIA_VELHO,
    anterior: "0.2.2",
    checar: (n) => {
      if (n === 1) throw new Error("sem internet"); // a busca de abertura falhou: o dia continua livre
      return true;
    },
  });
  assert.equal(r.buscas, 1);
  r.relogio.agora += 3 * 60 * 1000; // ela volta para a janela 3 minutos depois
  r.janela.ouvintes.focus();
  await esperar();
  assert.equal(r.buscas, 2);
  assert.equal(r.instalacoes, 0);
  assert.match(r.el.texto.textContent, /^Tem uma versão nova do programa \(0\.2\.3\)\./);
  assert.equal(r.guardado.get(CHAVE_DO_DIA), DIA_VELHO); // o dia de hoje continua livre: só a busca de abertura marca o dia
});

await cenario("botão 'Procurar atualização' (Minha conta) nunca instala sozinho, mesmo com o dia ainda livre", async () => {
  const r = await abrir({
    dia: DIA_VELHO,
    anterior: "0.2.2",
    checar: (n) => {
      if (n === 1) throw new Error("sem internet"); // a busca de abertura falhou: o dia continua livre
      return true;
    },
  });
  await r.el.procurar.ouvintes.click({ type: "click" }); // ela aperta o botão de Minha conta
  assert.equal(r.buscas, 2);
  assert.equal(r.instalacoes, 0);
  assert.equal(r.el.status.textContent, "Há uma versão nova: 0.2.3.");
  assert.match(r.el.texto.textContent, /^Tem uma versão nova do programa \(0\.2\.3\)\./);
  assert.equal(r.el.botoes.hidden, false);
  assert.equal(r.guardado.get(CHAVE_DO_DIA), DIA_VELHO);
});

console.log(`\n${passaram} cenários, todos os cenários passaram.`);
