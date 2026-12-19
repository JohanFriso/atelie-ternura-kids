// Cópia de segurança (Etapa 10).
//
// Uma vez por dia, na primeira vez que o programa abre (e a cada hora, enquanto ele ficar aberto, para pegar a virada do
// dia), este arquivo guarda uma cópia de TUDO o que está no banco de dados, num arquivo da pasta Documentos do computador:
//   Documentos\Ateliê Ternura Kids\Cópias de segurança\copia-AAAA-MM-DD_HH-MM-SS.json
// Aqui também ficam o botão "Fazer cópia agora" (o cartão em Minha conta) e o aviso que aparece no alto de todas as
// telas quando a cópia não pôde ser feita: uma cópia que falha sem ninguém ver é pior do que nenhuma.
//
// Como funciona:
//   1) o banco monta a cópia: a função exportar_dados() (supabase/migrations/*_exportar_dados.sql) devolve, de uma vez só,
//      todas as linhas de todas as tabelas da conta;
//   2) este arquivo embrulha o resultado (formato, data e totais) e entrega ao lado Rust (src-tauri/src/lib.rs, comando
//      "salvar_copia"), que grava o arquivo e apaga as cópias velhas (src-tauri/src/copias.rs). O JavaScript do programa não
//      grava nada no disco sozinho;
//   3) o que vai: o ateliê, as clientes, as crianças (com medidas e anotações), os pedidos, os materiais, os pagamentos
//      e as despesas avulsas.
//      A IMAGEM da logo não vai (ela mora no armazenamento de arquivos do Supabase; só o caminho dela vai no arquivo).
//
// Restaurar uma cópia NÃO é um botão do programa: se um dia for preciso, quem cuida do programa faz isso direto no banco.
// Num navegador comum (sem o Tauri) não há onde gravar o arquivo: o cartão fica escondido e nada daqui roda.
// ponytail: o programa serve uma conta só por computador; cópias de contas diferentes se misturariam na mesma pasta.
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { ErroDeDados, esperar } from "./erros.js";
import { contar, formatarData } from "./formatos.js";

const $ = (seletor) => document.querySelector(seletor);

// ---------- Peças da página (procuradas uma vez só) ----------
const cartao = $("#cartao-copia");
const textoUltima = $("#copia-ultima");
const linhaPasta = $("#copia-pasta-linha");
const textoPasta = $("#copia-pasta");
const caixaDoCartao = $("#copia-mensagem");
const botaoCopia = $("#botao-copia");
const faixa = $("#copia-aviso"); // o aviso no alto de todas as telas (fica no index.html, antes das telas)

// ---------- Regras ----------
const LISTAS = ["maes", "criancas", "pedidos", "materiais_pedido", "pagamentos", "despesas"]; // as partes da cópia que são listas (o ateliê é um objeto só)
const UMA_HORA = 60 * 60 * 1000;
const SEGUNDOS_DO_TUDO_CERTO = 6; // o "cópia feita" some sozinho, como o aviso verde das outras telas (js/tela.js)

// ---------- O que a tela sabe no momento ----------
const estado = {
  nomes: null, // os nomes dos arquivos de cópia que existem, da mais nova para a mais velha; null = ainda não perguntou
  pasta: "", // a pasta onde eles ficam
  erro: "", // a frase do último erro; vazia quando a última tentativa deu certo
  feita: null, // os totais da cópia que acabou de ser feita (para o "cópia feita"); null = nada a mostrar
};
let emAndamento = null; // a cópia que está sendo feita agora (uma promessa); null = nenhuma. O clique e o relógio dividem a mesma.
let geracao = 0; // sobe quando ela sai do programa: uma resposta que chega atrasada, de antes da saída, é descartada
let relogio = null; // o cronômetro da conferência de hora em hora (só existe com o programa aberto e logada)
let relogioDoTudoCerto = null; // o cronômetro que apaga o "cópia feita"


// =============================================================================
// AJUDANTES
// =============================================================================

// `window.__TAURI__` só existe dentro da janela do programa (ligado por `withGlobalTauri` no tauri.conf.json).
const dentroDoPrograma = () => Boolean(window.__TAURI__?.core?.invoke);
const chamarRust = (comando, argumentos) => window.__TAURI__.core.invoke(comando, argumentos);

const doisDigitos = (numero) => String(numero).padStart(2, "0");
// O dia no relógio do computador, no formato do banco: "2026-12-09". (O toISOString() daria o dia de Greenwich.)
const diaDe = (data) => `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
// O nome do arquivo: copia-2026-12-09_14-30-05.json. O lado Rust só aceita EXATAMENTE este molde (src-tauri/src/copias.rs).
const nomeDaCopia = (agora) =>
  `copia-${diaDe(agora)}_${doisDigitos(agora.getHours())}-${doisDigitos(agora.getMinutes())}-${doisDigitos(agora.getSeconds())}.json`;

// "copia-2026-12-09_14-30-05.json" → "hoje às 14:30" ("ontem às ...", ou "08/12/2026 às ..." para os outros dias)
function descreverCopia(nome) {
  const dia = nome.slice(6, 16);
  const hora = `${nome.slice(17, 19)}:${nome.slice(20, 22)}`;
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  const quando = dia === diaDe(new Date()) ? "hoje" : dia === diaDe(ontem) ? "ontem" : formatarData(dia);
  return `${quando} às ${hora}`;
}

// Já existe alguma cópia de HOJE? Olha TODAS as cópias, não só a mais nova: um arquivo com data errada (de um relógio
// desacertado) não pode esconder a falta da de hoje.
const temCopiaDeHoje = () => Boolean(estado.nomes?.some((nome) => nome.startsWith(`copia-${diaDe(new Date())}_`)));

// O erro de uma cópia vira uma frase: o lado Rust devolve o texto pronto (uma string); o banco, um ErroDeDados.
const fraseDoErro = (erro) => (typeof erro === "string" ? erro : erro?.message) || "Erro desconhecido.";

// "3 clientes, 4 crianças, 5 pedidos, 7 pagamentos, 2 materiais, 3 despesas"
const resumir = (totais) =>
  [
    contar(totais.maes, "cliente", "clientes"),
    contar(totais.criancas, "criança", "crianças"),
    contar(totais.pedidos, "pedido", "pedidos"),
    contar(totais.pagamentos, "pagamento", "pagamentos"),
    contar(totais.materiais_pedido, "material", "materiais"),
    contar(totais.despesas, "despesa", "despesas"),
  ].join(", ");


// =============================================================================
// FAZER A CÓPIA
// =============================================================================

// Pede ao banco todos os dados e monta o texto do arquivo. Devolve { texto, totais }.
async function montarCopia() {
  const dados = await esperar(banco.rpc("exportar_dados"));
  // Confere a forma antes de gravar: um arquivo de "cópia" vazio ou torto seria pior do que nenhum, porque pareceria bom.
  if (!dados || typeof dados !== "object" || !("atelie" in dados) || !LISTAS.every((lista) => Array.isArray(dados[lista]))) {
    throw new ErroDeDados("O banco de dados devolveu a cópia num formato inesperado. Tente de novo em instantes.");
  }
  const totais = Object.fromEntries(LISTAS.map((lista) => [lista, dados[lista].length]));
  const documento = {
    formato: "atelie-ternura-kids/copia-de-seguranca", // se um dia o jeito de guardar mudar, a "versao_do_formato" sobe
    versao_do_formato: 1,
    gerado_em: new Date().toISOString(), // horário de Greenwich; o nome do arquivo tem a hora do computador
    totais, // quantas linhas há em cada lista: para conferir de relance se a cópia veio completa
    dados,
  };
  // ponytail: o arquivo inteiro vai numa única chamada ao lado Rust (algumas centenas de KB num ateliê pequeno);
  // se as cópias passarem de dezenas de MB, gravar em partes.
  return { texto: JSON.stringify(documento, null, 2), totais }; // com recuos: dá para abrir no Bloco de Notas e ler
}

// Faz uma cópia agora e guarda o resultado em `estado`. NUNCA dá erro para quem chama: o que deu errado vira `estado.erro`.
// Se já há uma cópia sendo feita (o relógio e o botão podem coincidir), devolve essa mesma, em vez de começar outra.
export function fazerCopia() {
  if (emAndamento) return emAndamento;
  const minha = geracao;
  const promessa = (async () => {
    try {
      const { texto, totais } = await montarCopia();
      const [pasta, nomes] = await chamarRust("salvar_copia", { nome: nomeDaCopia(new Date()), conteudo: texto });
      if (minha !== geracao) return; // ela saiu do programa no meio: o resultado já não interessa
      Object.assign(estado, { pasta, nomes, erro: "", feita: totais });
      clearTimeout(relogioDoTudoCerto);
      relogioDoTudoCerto = setTimeout(() => {
        estado.feita = null;
        desenhar();
      }, SEGUNDOS_DO_TUDO_CERTO * 1000);
    } catch (erro) {
      console.error("Cópia de segurança não feita:", erro); // para quem desenvolve; o texto de verdade vai para a tela
      if (minha !== geracao) return;
      Object.assign(estado, { erro: fraseDoErro(erro), feita: null });
    }
  })();
  emAndamento = promessa;
  promessa.finally(() => {
    if (emAndamento === promessa) emAndamento = null;
    desenhar();
  });
  desenhar(); // o botão já passa a dizer "Fazendo a cópia…"
  return promessa;
}

// Pergunta ao lado Rust quais cópias existem. Devolve false (e guarda o erro) se não conseguiu perguntar.
async function lerPasta() {
  const minha = geracao;
  try {
    const [pasta, nomes] = await chamarRust("listar_copias");
    if (minha === geracao) Object.assign(estado, { pasta, nomes });
    return minha === geracao;
  } catch (erro) {
    console.error("Não foi possível ver as cópias que existem:", erro);
    if (minha === geracao) estado.erro = fraseDoErro(erro);
    return false;
  }
}

// A cópia automática: se ainda não há nenhuma cópia de HOJE, faz uma. É chamada quando o programa abre, a cada hora,
// quando a internet volta e quando ela abre a tela Minha conta; fora a primeira do dia, não faz nada.
async function copiaDoDia() {
  if (emAndamento || !dentroDoPrograma()) return;
  if (!(await lerPasta())) return desenhar();
  if (emAndamento) return desenhar(); // ela clicou em "Fazer cópia agora" enquanto a pasta era lida: essa cópia vale por esta
  if (temCopiaDeHoje()) {
    estado.erro = ""; // há cópia de hoje: um erro de antes não vale mais
    return desenhar();
  }
  await fazerCopia();
}


// =============================================================================
// O QUE APARECE NA TELA
// =============================================================================

// Escreve ícone + frase numa caixa de aviso (.mensagem). `botao` (opcional) é um botão extra, como o "Ver em Minha conta".
// Só mexe na caixa quando a frase muda: o leitor de tela não repete o mesmo aviso a cada vez que a tela é redesenhada.
function pintar(caixa, tipo, texto, botao = null) {
  const marca = `${tipo}|${texto}`;
  if (caixa.dataset.marca !== marca) {
    caixa.dataset.marca = marca;
    caixa.className = `mensagem mensagem--${tipo}`;
    caixa.setAttribute("role", tipo === "erro" ? "alert" : "status"); // erro é lido na hora
    caixa.replaceChildren(...[icone(tipo === "ok" ? "check" : "alerta"), h("span", {}, texto), botao].filter(Boolean));
  }
  caixa.hidden = false;
}

function esconder(caixa) {
  caixa.hidden = true;
  delete caixa.dataset.marca;
}

// Redesenha o cartão (em Minha conta) e o aviso do alto das telas, a partir de `estado`. Pode ser chamada à vontade.
function desenhar() {
  cartao.hidden = !dentroDoPrograma();

  const ultima = estado.nomes?.[0];
  textoUltima.textContent = estado.nomes === null ? "conferindo…" : ultima ? descreverCopia(ultima) : "ainda não foi feita nenhuma";
  linhaPasta.hidden = !estado.pasta;
  textoPasta.textContent = estado.pasta;

  botaoCopia.disabled = Boolean(emAndamento);
  botaoCopia.textContent = emAndamento ? "Fazendo a cópia…" : "Fazer cópia agora";

  if (estado.erro) pintar(caixaDoCartao, "erro", `A cópia de segurança não foi feita. ${estado.erro}`);
  else if (estado.feita) pintar(caixaDoCartao, "ok", `Cópia feita: ${resumir(estado.feita)}.`);
  else esconder(caixaDoCartao);

  // O aviso do alto de todas as telas: só quando falhou E ainda não há cópia de hoje (uma cópia extra, pedida no botão, que
  // falha não apaga a de hoje), e não em Minha conta (onde o cartão já diz tudo).
  if (estado.erro && !temCopiaDeHoje() && location.hash !== "#conta") {
    const ver = h("button", { class: "botao botao--contorno botao--pequeno", type: "button", onclick: () => { location.hash = "conta"; } }, "Ver em Minha conta");
    pintar(faixa, "erro", "A cópia de segurança de hoje não foi feita.", ver);
  } else {
    esconder(faixa);
  }
}


// =============================================================================
// LIGAÇÕES COM O RESTO DO PROGRAMA (o main.js chama estas três)
// =============================================================================

// Quando ela entra (ou o programa abre já com o login guardado): liga a cópia automática.
export function iniciarCopias() {
  if (!dentroDoPrograma()) return;
  copiaDoDia();
  clearInterval(relogio);
  relogio = setInterval(copiaDoDia, UMA_HORA);
}

// Quando ela sai: desliga o relógio e esquece tudo o que a tela sabia.
export function pararCopias() {
  geracao++; // respostas que ainda estão a caminho deixam de valer
  clearInterval(relogio);
  relogio = null;
  clearTimeout(relogioDoTudoCerto);
  Object.assign(estado, { nomes: null, pasta: "", erro: "", feita: null });
  desenhar();
}

// Cada vez que a aba Minha conta passa a aparecer: mostra o que se sabe e confere a pasta (que ela pode ter mexido).
export function mostrarCopia() {
  desenhar();
  return copiaDoDia();
}

botaoCopia.addEventListener("click", async () => {
  await fazerCopia();
  botaoCopia.focus({ preventScroll: true }); // desativado durante a cópia, o botão perdeu o foco do teclado
});
// O aviso do alto some (ou aparece) quando ela troca de aba: em Minha conta ele não é necessário.
window.addEventListener("hashchange", desenhar);
// A internet voltou: se a cópia de hoje falhou por falta de conexão, tenta já, sem esperar a próxima hora.
window.addEventListener("online", () => {
  if (relogio) copiaDoDia();
});

desenhar();
