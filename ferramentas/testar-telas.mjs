// Teste das telas de verdade (index.html + js), num navegador sem janela e com um banco de MENTIRA: nada encosta no Supabase.
// Uso, na pasta do projeto:   node ferramentas/testar-telas.mjs [parte do nome de um cenário]
// Precisa de um navegador da família do Chrome (o motor do programa é o mesmo): usa o do Playwright ou o Vivaldi deste computador;
// para usar outro, ponha o caminho dele na variável NAVEGADOR.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "../src");
const LOCAL = process.env.LOCALAPPDATA ?? "";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };

// ---------- O banco de mentira (roda DENTRO da página, no lugar do vendor/supabase.js) ----------
function bancoDeMentira() {
  const dados = JSON.parse(sessionStorage.getItem("dados") ?? "{}");
  // O que os cenários leem e mexem: `gravacoes` = o que chegou ao banco; `segurar` = as buscas de pedidos esperam `soltar()`;
  // `perderResposta` = a próxima gravação acontece, mas a resposta "se perde" (internet caiu no meio).
  const teste = (window.__teste = { dados, gravacoes: [], segurar: false, presas: [], perderResposta: false, soltar() { teste.segurar = false; for (const ir of teste.presas.splice(0)) ir(); } });

  class Consulta {
    constructor(tabela) { Object.assign(this, { tabela, acao: "ler", filtros: [], ordem: null, maximo: Infinity, um: false }); }
    select() { return this; }
    eq(c, v) { this.filtros.push((l) => (l[c] ?? null) === v); return this; }
    neq(c, v) { this.filtros.push((l) => l[c] !== v); return this; }
    is(c, v) { return this.eq(c, v); }
    order(c, { ascending = true } = {}) { this.ordem = (a, b) => (a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0) * (ascending ? 1 : -1); return this; }
    limit(n) { this.maximo = n; return this; }
    single() { this.um = true; return this; }
    maybeSingle() { return this.single(); }
    insert(linha) { return Object.assign(this, { acao: "incluir", linha }); }
    update(linha) { return Object.assign(this, { acao: "alterar", linha }); }
    delete() { return Object.assign(this, { acao: "apagar" }); }
    async responder() {
      const linhas = (dados[this.tabela] ??= []);
      if (this.acao === "incluir") {
        const nova = { id: crypto.randomUUID(), ...this.linha };
        if (linhas.some((l) => l.id === nova.id)) return { data: null, error: { code: "23505" }, status: 409 };
        linhas.push(nova);
        teste.gravacoes.push({ tabela: this.tabela, ...nova });
        if (this.tabela === "pagamentos") dados.pedidos.find((p) => p.id === nova.pedido_id).pagamentos.push(nova);
        if (teste.perderResposta) { teste.perderResposta = false; return { data: null, error: { message: "Failed to fetch" }, status: 0 }; }
        return { data: this.um ? structuredClone(nova) : null, error: null, status: 201 };
      }
      let achadas = linhas.filter((l) => this.filtros.every((f) => f(l)));
      if (this.acao === "alterar") for (const l of achadas) Object.assign(l, this.linha);
      if (this.ordem) achadas = achadas.toSorted(this.ordem);
      const resposta = structuredClone(achadas.slice(0, this.maximo));
      if (this.acao === "ler" && this.tabela === "pedidos" && teste.segurar) await new Promise((ir) => teste.presas.push(ir));
      return { data: this.um ? (resposta[0] ?? null) : resposta, error: null, status: 200 };
    }
    then(certo, errado) { return this.responder().then(certo, errado); }
  }

  window.supabase = {
    createClient: () => ({
      from: (tabela) => new Consulta(tabela),
      rpc: async (nome, dadosDaChamada) => { teste.gravacoes.push({ rpc: nome, ...dadosDaChamada }); return { data: null, error: null, status: 200 }; },
      storage: { from: () => ({ download: async () => ({ data: null, error: { status: 404 } }) }) },
      auth: { onAuthStateChange: (avisar) => setTimeout(() => avisar("INITIAL_SESSION", { user: { id: "u1", email: "teste@exemplo.invalid" } })), getSession: async () => ({ data: { session: null } }), signOut: async () => {} },
    }),
  };
}

// ---------- O servidor das telas e o navegador ----------
const servidor = http.createServer((pedido, resposta) => {
  const caminho = decodeURIComponent(new URL(pedido.url, "http://x").pathname);
  if (caminho === "/vendor/supabase.js") return resposta.writeHead(200, { "Content-Type": TIPOS[".js"] }).end(`(${bancoDeMentira})()`);
  if (caminho === "/vazia") return resposta.writeHead(200, { "Content-Type": TIPOS[".html"] }).end("<!doctype html>");
  const arquivo = path.join(SRC, caminho === "/" ? "index.html" : caminho);
  if (!arquivo.startsWith(SRC) || !fs.existsSync(arquivo)) return resposta.writeHead(404).end();
  resposta.writeHead(200, { "Content-Type": TIPOS[path.extname(arquivo)] ?? "application/octet-stream" }).end(fs.readFileSync(arquivo));
});
await new Promise((ir) => servidor.listen(0, "127.0.0.1", ir));
const ENDERECO = `http://127.0.0.1:${servidor.address().port}`;

const doPlaywright = path.join(LOCAL, "ms-playwright");
const candidatos = [
  process.env.NAVEGADOR,
  ...(fs.existsSync(doPlaywright) ? fs.globSync("chromium_headless_shell-*/*/*.exe", { cwd: doPlaywright }).map((c) => path.join(doPlaywright, c)) : []),
  path.join(LOCAL, "Vivaldi/Application/vivaldi.exe"),
];
const navegadorExe = candidatos.find((c) => c && fs.existsSync(c));
if (!navegadorExe) throw new Error("Nenhum navegador encontrado: ponha o caminho de um na variável NAVEGADOR.");
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "atelie-telas-"));
const navegador = spawn(navegadorExe, ["--headless", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const portaDoNavegador = await new Promise((ir, falhou) => {
  let texto = "";
  navegador.stderr.on("data", (pedaco) => { texto += pedaco; const achou = texto.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (achou) ir(achou[1]); });
  navegador.on("exit", () => falhou(new Error(`O navegador fechou sozinho.\n${texto}`)));
});

const aba = await (await fetch(`http://127.0.0.1:${portaDoNavegador}/json/new?about:blank`, { method: "PUT" })).json();
const fio = new WebSocket(aba.webSocketDebuggerUrl);
await new Promise((ir) => fio.addEventListener("open", ir));
const esperando = new Map();
const errosDaPagina = [];
let numero = 0;
fio.addEventListener("message", ({ data }) => {
  const m = JSON.parse(data);
  if (m.method === "Runtime.exceptionThrown") errosDaPagina.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.id) { esperando.get(m.id)(m); esperando.delete(m.id); }
});
const mandar = (method, params = {}) => new Promise((ir, falhou) => {
  esperando.set(++numero, (m) => (m.error ? falhou(new Error(`${method}: ${m.error.message}`)) : ir(m.result)));
  fio.send(JSON.stringify({ id: numero, method, params }));
});
await mandar("Runtime.enable");
await mandar("Page.enable");

// Roda `funcao` na página (com os argumentos dados) e devolve o resultado.
async function na(funcao, ...argumentos) {
  const r = await mandar("Runtime.evaluate", { expression: `(${funcao})(...${JSON.stringify(argumentos)})`, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}
// Espera até `funcao` devolver algo verdadeiro na página (no máximo 3 segundos).
async function ate(oQue, funcao, ...argumentos) {
  for (let i = 0; i < 150; i++) {
    if (await na(funcao, ...argumentos)) return;
    await new Promise((ir) => setTimeout(ir, 20));
  }
  assert.fail(`não aconteceu: ${oQue}`);
}
const respiro = () => new Promise((ir) => setTimeout(ir, 60)); // para conferir que algo NÃO aconteceu
async function clicar(seletor) {
  await ate(`${seletor} à vista`, (s) => document.querySelector(s)?.checkVisibility() && !document.querySelector(s).disabled, seletor);
  await na((s) => document.querySelector(s).click(), seletor);
}
async function digitar(seletor, texto) {
  await ate(`${seletor} à vista`, (s) => document.querySelector(s)?.checkVisibility(), seletor);
  await na((s) => document.querySelector(s).focus(), seletor);
  await mandar("Input.insertText", { text: texto }); // digitação de verdade: dispara o evento input
}
async function esc() {
  const tecla = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 };
  await mandar("Input.dispatchKeyEvent", { type: "keyDown", ...tecla });
  await mandar("Input.dispatchKeyEvent", { type: "keyUp", ...tecla });
  await respiro();
}
const aberta = (id) => na((i) => document.getElementById(i).open, id);
const vista = (tela) => na((t) => document.querySelector(`[data-tela="${t}"] > [data-vista]:not([hidden])`)?.dataset.vista ?? document.querySelector(`[data-tela="${t}"] [data-vista]:not([hidden])`).dataset.vista, tela);

// Abre o programa do zero, já com o login feito, em `tela` e com estes dados no banco.
async function abrir(dados, tela = "producao") {
  const ir = async (url) => {
    await mandar("Page.navigate", { url });
    await ate("página carregada", (u) => location.href === u && document.readyState === "complete", url);
  };
  await ir(`${ENDERECO}/vazia`);
  await na((d) => { localStorage.clear(); sessionStorage.setItem("dados", JSON.stringify(d)); }, dados);
  await ir(`${ENDERECO}/#${tela}`);
  await ate("programa aberto", () => !document.querySelector("#app").hidden);
}

const MAE = { id: "m1", nome: "Camila Teste", telefone: "11999998888", medidas: {}, medidas_em: null, criado_em: "2026-12-01", criancas: [{ id: "c1" }] };
const CRIANCA = { id: "c1", mae_id: "m1", nome: "Helena Teste", ficha: "menina", medidas: {}, medidas_em: null, anotacoes: null };
const pedido = (id, mais = {}) => ({
  id, produto: "Vestido", quantidade: 1, valor_total: 100, forma_pagamento: "pix", prazo_entrega: "2026-12-30", etapa: "aprovado", entregue_em: null, criado_em: "2026-12-01T10:00:00Z",
  mae_id: "m1", crianca_id: "c1", cliente_avulsa: null, status: "ativo", arquivado_em: null, maes: { nome: MAE.nome, telefone: MAE.telefone }, criancas: { nome: CRIANCA.nome },
  pagamentos: [], materiais_pedido: [], ...mais,
});
const base = (...pedidos) => ({ maes: [MAE], criancas: [CRIANCA], pedidos, pagamentos: [] });
const cartao = (id, acao) => `[data-pedido="${id}"] [data-acao="${acao}"]`;
const pagamentos = () => na(() => __teste.gravacoes.filter((g) => g.tabela === "pagamentos").map((g) => g.valor));
// Sai da aba Produção e volta: o quadro busca os pedidos de novo, e a busca fica presa até `soltar`.
async function buscarSegurando() {
  await na(() => { __teste.segurar = true; location.hash = "clientes"; });
  await respiro();
  await na(() => { location.hash = "producao"; });
  await ate("busca a caminho", () => __teste.presas.length > 0);
}

// ---------- Os cenários ----------
const cenarios = {
  async "quitar: a busca que chega com a pergunta aberta não faz o pagamento sumir do quadro"() {
    await abrir(base(pedido("p1")));
    await ate("cartão", (s) => document.querySelector(s), cartao("p1", "quitar"));
    await buscarSegurando();
    await clicar(cartao("p1", "quitar"));
    await na(() => __teste.soltar());
    await respiro();
    await clicar("#dialogo-confirmar");
    await ate("o pagamento chegou ao banco", () => __teste.gravacoes.length > 0);
    await respiro();
    assert.deepEqual(await pagamentos(), [100]);
    assert.equal(await na((s) => document.querySelector(s) === null, cartao("p1", "quitar")), true, "o cartão ainda oferece “Marcar como quitado” (o segundo clique registraria outro pagamento)");
  },

  async "quitar: se o que falta mudou com a pergunta aberta, não registra e avisa"() {
    await abrir(base(pedido("p1")));
    await ate("cartão", (s) => document.querySelector(s), cartao("p1", "quitar"));
    await na(() => { __teste.dados.pedidos[0].pagamentos.push({ id: "g1", valor: 60, data: "2026-12-20", tipo: "entrada" }); });
    await buscarSegurando();
    await clicar(cartao("p1", "quitar"));
    await na(() => __teste.soltar());
    await respiro();
    await clicar("#dialogo-confirmar");
    await respiro();
    assert.deepEqual(await pagamentos(), []);
    assert.match(await na(() => document.querySelector("#producao-aviso").textContent), /mudou/);
  },

  async "quitar: resposta perdida e segundo clique registram um pagamento só"() {
    await abrir(base(pedido("p1")));
    await ate("cartão", (s) => document.querySelector(s), cartao("p1", "quitar"));
    await na(() => { __teste.perderResposta = true; __teste.segurar = true; });
    await clicar(cartao("p1", "quitar"));
    await clicar("#dialogo-confirmar");
    await ate("aviso de erro", () => document.querySelector("#producao-aviso.mensagem--erro")?.checkVisibility());
    await clicar(cartao("p1", "quitar")); // a busca que mostraria o pagamento ainda não voltou
    await clicar("#dialogo-confirmar");
    await respiro();
    await na(() => __teste.soltar());
    await ate("cartão pago", (s) => document.querySelector(s) === null, cartao("p1", "quitar"));
    assert.deepEqual(await pagamentos(), [100]);
  },

  async "quadro: o entregue que ainda deve continua à vista, por mais antigo que seja"() {
    const dia = (i) => `2026-11-${String(30 - (i % 30)).padStart(2, "0")}`;
    const pagos = Array.from({ length: 33 }, (_, i) => pedido(`e${i}`, { etapa: "entregue", entregue_em: dia(i % 28), pagamentos: [{ id: `g${i}`, valor: 100, data: "2026-11-01", tipo: "entrada" }] }));
    await abrir(base(...pagos, pedido("deve", { etapa: "entregue", entregue_em: "2026-01-05" })));
    await ate("coluna Entregue", () => document.querySelectorAll('[data-etapa="entregue"] .pedido').length > 0);
    assert.equal(await na(() => document.querySelector('[data-pedido="deve"]') !== null), true, "o pedido com saldo sumiu do quadro");
    assert.equal(await na(() => document.querySelectorAll('[data-etapa="entregue"] .pedido').length), 31);
    assert.match(await na(() => document.querySelector('[data-etapa="entregue"]').lastElementChild.textContent), /30 entregues mais recentes/);
    await abrir(base(...pagos.slice(0, 30)));
    await ate("coluna Entregue", () => document.querySelectorAll('[data-etapa="entregue"] .pedido').length === 30);
    assert.equal(await na(() => document.querySelector('[data-etapa="entregue"]').textContent.includes("mais recentes")), false, "com todos à vista não há o que avisar");
  },

  async "janela: Cancelar e Esc perguntam antes de jogar fora o que foi digitado"() {
    await abrir(base(pedido("p1")));
    await clicar(cartao("p1", "editar"));
    const campo = "#janela-corpo input[type=text]";
    await digitar(campo, " novo");
    const texto = await na((s) => document.querySelector(s).value, campo);
    await clicar("#janela-corpo .dialogo__acoes button[type=button]");
    await ate("a pergunta", () => document.querySelector("#dialogo").open);
    await clicar("#dialogo-voltar");
    assert.equal(await aberta("janela"), true);
    assert.equal(await na((s) => document.querySelector(s).value, campo), texto);
    for (let vez = 1; vez <= 4; vez++) { // o navegador deixa de respeitar o "não feche" do Esc quando ele se repete: por isso várias vezes
      await esc();
      assert.deepEqual([await aberta("dialogo"), await aberta("janela")], [true, true], `Esc ${vez}: deveria perguntar`);
      await esc();
      assert.deepEqual([await aberta("dialogo"), await aberta("janela")], [false, true], `Esc na pergunta ${vez}: deveria voltar para a janela`);
    }
    await esc();
    await clicar("#dialogo-confirmar");
    await ate("janela fechada", () => !document.querySelector("#janela").open);
    // Aberta de novo e sem digitar nada: fecha direto.
    await clicar(cartao("p1", "editar"));
    await esc();
    assert.deepEqual([await aberta("dialogo"), await aberta("janela")], [false, false]);
  },

  async "janela: salvar nunca pergunta"() {
    await abrir(base(pedido("p1")));
    await clicar(cartao("p1", "editar"));
    await digitar("#janela-corpo input[type=text]", " novo");
    await clicar("#janela-corpo button[type=submit]");
    await ate("janela fechada", () => !document.querySelector("#janela").open);
    assert.equal(await aberta("dialogo"), false);
    assert.equal(await na(() => __teste.gravacoes.some((g) => g.rpc === "salvar_pedido")), true);
  },

  async "janela de excluir a cliente: a palavra de confirmação não é um dado, e Voltar fecha direto"() {
    await abrir(base(), "clientes");
    await clicar('[data-tela="clientes"] .lista button');
    await clicar("#botao-excluir-mae");
    await digitar("#excluir-confirmar", "confir");
    await clicar("#janela-corpo .dialogo__acoes button[type=button]");
    await respiro();
    assert.deepEqual([await aberta("dialogo"), await aberta("janela")], [false, false]);
  },
};

// Os três formulários de tela cheia: Cancelar (embaixo) e Voltar (no alto) perguntam só se algo foi digitado.
const formularios = {
  "novo pedido": { tela: "producao", abrirForm: ["#botao-novo-pedido"], campo: "#pedido-produto", sair: ["#botao-cancelar-pedido", "#botao-voltar-pedido"], fora: "quadro" },
  cliente: { tela: "clientes", abrirForm: ["#botao-nova-mae"], campo: "#form-mae input[type=text]", sair: ["#botao-cancelar-mae", "#botao-voltar-mae"], fora: "lista" },
  "criança": { tela: "clientes", abrirForm: ['[data-tela="clientes"] .lista button', "#botao-nova-crianca"], campo: "#form-crianca input[type=text]", sair: ["#botao-cancelar-crianca", "#botao-voltar-crianca"], fora: "mae" },
};
for (const [nome, f] of Object.entries(formularios)) {
  cenarios[`formulário de ${nome}: Cancelar e Voltar perguntam antes de jogar fora o que foi digitado`] = async () => {
    await abrir(base(), f.tela);
    for (const passo of f.abrirForm) await clicar(passo);
    const dentro = await vista(f.tela);
    for (const botao of f.sair) {
      await digitar(f.campo, "abc");
      await clicar(botao);
      await ate("a pergunta", () => document.querySelector("#dialogo").open);
      await clicar("#dialogo-voltar");
      await respiro();
      assert.equal(await vista(f.tela), dentro);
      assert.match(await na((s) => document.querySelector(s).value, f.campo), /abc/);
      await clicar(botao);
      await clicar("#dialogo-confirmar");
      await respiro();
      assert.notEqual(await vista(f.tela), dentro, "disse que descarta e o formulário continuou aberto");
      await clicar(f.abrirForm.at(-1)); // aberto de novo, vazio
      await clicar(botao);
      await respiro();
      assert.equal(await aberta("dialogo"), false, "nada foi digitado: não há o que perguntar");
      assert.notEqual(await vista(f.tela), dentro);
      await clicar(f.abrirForm.at(-1));
    }
  };
}

let falhas = 0, passaram = 0;
try {
  for (const [nome, corpo] of Object.entries(cenarios).filter(([nome]) => nome.includes(process.argv[2] ?? ""))) {
    errosDaPagina.length = 0;
    try {
      await corpo();
      assert.deepEqual(errosDaPagina, [], "a página deu erro");
      passaram++;
      console.log(`OK      ${nome}`);
    } catch (erro) {
      falhas++;
      console.log(`FALHOU  ${nome}\n        ${erro.message.split("\n").slice(0, 4).join("\n        ")}`);
    }
  }
} finally {
  navegador.removeAllListeners("exit");
  const fechou = new Promise((ir) => navegador.on("exit", ir));
  mandar("Browser.close").catch(() => {});
  await Promise.race([fechou, new Promise((ir) => setTimeout(ir, 3000))]);
  navegador.kill();
  servidor.close();
  fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
console.log(falhas ? `${falhas} cenário(s) falharam, ${passaram} passaram` : `todos os ${passaram} cenários passaram`);
process.exit(falhas ? 1 : 0);
