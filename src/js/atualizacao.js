// Atualização automática do programa (Etapa 12).
//
// Ao abrir, de 10 em 10 minutos e quando ela volta para a janela, o programa pergunta ao GitHub se há uma versão mais nova que a
// instalada (o GitHub não tem como chamar o programa: quem pergunta é sempre ele). Se houver, aparece uma faixa no pé da janela
// com o botão "Atualizar agora". Quem baixa, confere a assinatura e instala é o plugin do Tauri:
// ele só aceita um arquivo assinado com a chave privada do Johan (a chave pública vai dentro do programa, em tauri.conf.json,
// seção plugins.updater). No Windows o programa fecha sozinho quando o instalador começa; o instalador mostra uma barrinha de
// progresso e abre o programa de novo.
//
// Na PRIMEIRA abertura do dia (pedido do Johan), se a busca de quando o programa abre achar uma versão nova, ele atualiza sozinho,
// sem esperar o clique, e a faixa conta o que está acontecendo. Só essa busca decide: as de depois (de 10 em 10 minutos, ao voltar
// para a janela, o botão de Minha conta) só mostram a faixa com o botão, para o programa nunca fechar de repente no meio do trabalho
// dela. "Primeira do dia" = nenhuma busca de abertura deu certo hoje: o dia fica marcado no localStorage depois da busca (achando
// versão nova ou não) e ANTES de instalar (se a instalação falhar e o programa reabrir na versão velha, não instala de novo em
// laço). Sem internet a busca falha e o dia não é gasto. Para avisar depois de reabrir, o programa anota a versão em que está A CADA
// abertura (e não na hora de instalar: no Windows ele fecha de repente quando o instalador começa e o WebView2 grava o localStorage
// com atraso, então uma anotação feita um segundo antes de fechar poderia se perder): se a anotada da vez anterior era outra, uma
// faixa avisa que o programa foi atualizado.
//
// Sem internet, ou sem versão nova, a faixa não aparece e ninguém é incomodado.
// `window.__TAURI__.updater` só existe dentro da janela do Tauri (ligado por `withGlobalTauri` no tauri.conf.json, como o
// `window.__TAURI__.app` do main.js): num navegador comum este arquivo não faz nada.
// As permissões estão em src-tauri/capabilities/default.json (updater:allow-check e updater:allow-download-and-install).
import { hoje } from "./formatos.js";

const atualizador = window.__TAURI__?.updater;

const INTERVALO_DA_BUSCA = 10 * 60 * 1000; // 10 minutos: com o programa aberto o dia todo, a versão nova aparece em até 10 minutos
const ESPERA_MINIMA = 2 * 60 * 1000; // ao voltar para a janela, só pergunta de novo se a última busca foi há mais de 2 minutos
const CHAVE_DO_DIA = "ternura-atualizacao-do-dia"; // no localStorage: o dia ("aaaa-mm-dd") em que a busca de abertura já deu certo
const CHAVE_DA_VERSAO = "ternura-versao-aberta"; // no localStorage: a versão em que o programa estava na última abertura (mudou = foi atualizado)
const SEGUNDOS_DO_AVISO = 15; // a faixa "O programa foi atualizado" some sozinha depois deste tempo

const faixa = document.querySelector("#atualizacao-aviso");
const texto = document.querySelector("#atualizacao-texto");
const botoes = document.querySelector("#atualizacao-botoes");
const botaoAtualizar = document.querySelector("#atualizacao-botao");
const botaoDepois = document.querySelector("#atualizacao-depois");
const linhaProcurar = document.querySelector("#atualizacao-linha");
const botaoProcurar = document.querySelector("#atualizacao-procurar");
const status = document.querySelector("#atualizacao-status");

let achada = null; // a versão nova que o GitHub anunciou (objeto "Update" do Tauri); null enquanto não houver
let ocupado = false; // true enquanto baixa e instala: não procura de novo nem aceita outro clique
let ultimaBusca = 0; // a hora da última busca (em milissegundos): voltar para a janela não repete a pergunta logo em seguida
let aoAbrir = true; // true só até a primeira busca (a de quando o programa abre): é a única que pode instalar sozinha

// Escreve a frase na faixa e a mostra. `comBotoes` false esconde os botões (durante o download).
function mostrarFaixa(frase, comBotoes) {
  if (texto.textContent !== frase) texto.textContent = frase; // só reescreve se mudou: o leitor de tela não repete a mesma frase
  botoes.hidden = !comBotoes;
  faixa.hidden = false;
}

function avisarVersaoNova() {
  botaoAtualizar.textContent = "Atualizar agora";
  mostrarFaixa(
    `Tem uma versão nova do programa (${achada.version}). Ao atualizar, ele fecha e abre sozinho: termine antes o que estiver fazendo.`,
    true,
  );
}

// `sozinha`: foi o programa que decidiu atualizar (primeira abertura do dia), e não ela que apertou o botão. Aí toda frase da faixa
// começa explicando por que ele está atualizando.
async function atualizar(sozinha = false) {
  if (!achada || ocupado) return;
  ocupado = true;
  const prefixo = sozinha ? `Versão nova (${achada.version}): atualizando sozinho. ` : "";
  let total = 0;
  let baixado = 0;
  mostrarFaixa(`${prefixo}Baixando a atualização…`, false);
  try {
    await achada.downloadAndInstall((evento) => {
      if (evento.event === "Started") {
        total = evento.data.contentLength ?? 0;
      } else if (evento.event === "Progress" && total) {
        baixado += evento.data.chunkLength;
        // De 10 em 10 por cento: mais fino que isso só faria o número piscar.
        mostrarFaixa(`${prefixo}Baixando a atualização… ${Math.floor((baixado / total) * 10) * 10}%`, false);
      } else if (evento.event === "Finished") {
        mostrarFaixa(`${prefixo}Instalando… o programa vai fechar e abrir de novo sozinho.`, false);
      }
    });
    // No Windows o programa já fechou antes de chegar aqui: quem sai é o próprio plugin, logo depois de abrir o instalador.
  } catch (erro) {
    console.warn("Atualização: não deu para instalar", erro);
    ocupado = false;
    botaoAtualizar.textContent = "Tentar de novo";
    mostrarFaixa("Não foi possível atualizar agora. Confira a internet e tente de novo.", true);
  }
}

// `aoPedido`: foi ela quem apertou "Procurar atualização" (Minha conta). Aí a resposta aparece sempre, mesmo quando não há nada
// de novo ou a busca falha; na busca automática, "nada de novo" e "sem internet" passam em silêncio.
async function procurar(aoPedido = false) {
  if (ocupado) return;
  ultimaBusca = Date.now();
  const deAbertura = aoAbrir && !aoPedido; // só a primeira busca depois de abrir o programa pode atualizar sozinha
  aoAbrir = false;
  if (aoPedido) status.textContent = "Procurando…";
  try {
    const nova = await atualizador.check({ timeout: 20000 }); // 20 s (o plugin conta em milissegundos)
    // Primeira abertura do dia = a busca de abertura deu certo e hoje ainda não tinha dado. O dia é marcado agora, achando versão
    // nova ou não, e antes de instalar (veja o começo do arquivo). Busca que falha (sem internet) cai no `catch` e não gasta o dia.
    const primeiraDoDia = deAbertura && localStorage.getItem(CHAVE_DO_DIA) !== hoje();
    if (primeiraDoDia) localStorage.setItem(CHAVE_DO_DIA, hoje());
    if (nova) {
      // A mesma versão que ela já dispensou com "Agora não" não volta sozinha: só quando ela pede ou quando sai uma mais nova.
      const jaAvisada = achada?.version === nova.version;
      achada = nova;
      if (primeiraDoDia) {
        await atualizar(true);
        return;
      }
      if (!jaAvisada || aoPedido) avisarVersaoNova();
      if (aoPedido) status.textContent = `Há uma versão nova: ${nova.version}.`;
    } else if (aoPedido) {
      status.textContent = "O programa já está na versão mais nova.";
    }
  } catch (erro) {
    console.warn("Atualização: não deu para procurar", erro);
    if (aoPedido) status.textContent = "Não consegui procurar agora. Confira a internet e tente de novo.";
  }
}

// A cada abertura: anota a versão em que o programa está e, se a anotada da vez anterior era OUTRA, é porque ele foi atualizado (por
// ela, no botão, ou sozinho): avisa. É a cada abertura, e não na hora de instalar, porque no Windows o programa fecha de repente
// quando o instalador começa e o WebView2 grava o localStorage com atraso: uma anotação feita um segundo antes de fechar poderia
// se perder. Sem anotação (primeira abertura de uma versão que já tem isto) não há com o que comparar: não avisa.
async function avisarSeAtualizou() {
  try {
    const atual = await window.__TAURI__.app.getVersion();
    const anterior = localStorage.getItem(CHAVE_DA_VERSAO);
    localStorage.setItem(CHAVE_DA_VERSAO, atual);
    if (!anterior || anterior === atual || !faixa.hidden) return; // faixa à mostra: a busca já achou uma versão ainda mais nova, que vale mais
    const frase = `O programa foi atualizado para a versão ${atual}.`;
    mostrarFaixa(frase, false);
    // Some sozinha, mas só se a faixa ainda for esta (outra pode ter tomado o lugar nesse tempo).
    setTimeout(() => {
      if (texto.textContent === frase) faixa.hidden = true;
    }, SEGUNDOS_DO_AVISO * 1000);
  } catch (erro) {
    console.warn("Atualização: não deu para conferir a versão", erro);
  }
}

if (atualizador) {
  botaoAtualizar.addEventListener("click", () => atualizar()); // com `() =>`: o clique não pode virar o `sozinha` de `atualizar`
  botaoDepois.addEventListener("click", () => {
    faixa.hidden = true;
  });
  botaoProcurar.addEventListener("click", () => procurar(true));
  linhaProcurar.hidden = false; // o botão de Minha conta só existe para quem está dentro do programa
  avisarSeAtualizou();
  procurar();
  setInterval(procurar, INTERVALO_DA_BUSCA);
  // Ao voltar para a janela (clicou nela, tirou do minimizado, voltou de outro programa) é quando ela olha para a tela: então é aí
  // que o aviso de uma versão que saiu enquanto isso deve aparecer. Tirar do minimizado nem sempre dá um "focus", então vale
  // também a página voltar a ficar visível.
  const voltouParaAJanela = () => {
    if (Date.now() - ultimaBusca > ESPERA_MINIMA) procurar();
  };
  window.addEventListener("focus", voltouParaAJanela);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) voltouParaAJanela();
  });
}
