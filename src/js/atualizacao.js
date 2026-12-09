// Atualização automática do programa (Etapa 12).
//
// Ao abrir, de 10 em 10 minutos e quando ela volta para a janela, o programa pergunta ao GitHub se há uma versão mais nova que a
// instalada (o GitHub não tem como chamar o programa: quem pergunta é sempre ele). Se houver, aparece uma faixa no pé da janela
// com o botão "Atualizar agora". Quem baixa, confere a assinatura e instala é o plugin do Tauri:
// ele só aceita um arquivo assinado com a chave privada do Johan (a chave pública vai dentro do programa, em tauri.conf.json,
// seção plugins.updater). No Windows o programa fecha sozinho quando o instalador começa; o instalador mostra uma barrinha de
// progresso e abre o programa de novo.
//
// Sem internet, ou sem versão nova, a faixa não aparece e ninguém é incomodado.
// `window.__TAURI__.updater` só existe dentro da janela do Tauri (ligado por `withGlobalTauri` no tauri.conf.json, como o
// `window.__TAURI__.app` do main.js): num navegador comum este arquivo não faz nada.
// As permissões estão em src-tauri/capabilities/default.json (updater:allow-check e updater:allow-download-and-install).
const atualizador = window.__TAURI__?.updater;

const INTERVALO_DA_BUSCA = 10 * 60 * 1000; // 10 minutos: com o programa aberto o dia todo, a versão nova aparece em até 10 minutos
const ESPERA_MINIMA = 2 * 60 * 1000; // ao voltar para a janela, só pergunta de novo se a última busca foi há mais de 2 minutos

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

async function atualizar() {
  if (!achada || ocupado) return;
  ocupado = true;
  let total = 0;
  let baixado = 0;
  mostrarFaixa("Baixando a atualização…", false);
  try {
    await achada.downloadAndInstall((evento) => {
      if (evento.event === "Started") {
        total = evento.data.contentLength ?? 0;
      } else if (evento.event === "Progress" && total) {
        baixado += evento.data.chunkLength;
        // De 10 em 10 por cento: mais fino que isso só faria o número piscar.
        mostrarFaixa(`Baixando a atualização… ${Math.floor((baixado / total) * 10) * 10}%`, false);
      } else if (evento.event === "Finished") {
        mostrarFaixa("Instalando… o programa vai fechar e abrir de novo sozinho.", false);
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
  if (aoPedido) status.textContent = "Procurando…";
  try {
    const nova = await atualizador.check({ timeout: 20000 }); // 20 s (o plugin conta em milissegundos)
    if (nova) {
      // A mesma versão que ela já dispensou com "Agora não" não volta sozinha: só quando ela pede ou quando sai uma mais nova.
      const jaAvisada = achada?.version === nova.version;
      achada = nova;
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

if (atualizador) {
  botaoAtualizar.addEventListener("click", atualizar);
  botaoDepois.addEventListener("click", () => {
    faixa.hidden = true;
  });
  botaoProcurar.addEventListener("click", () => procurar(true));
  linhaProcurar.hidden = false; // o botão de Minha conta só existe para quem está dentro do programa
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
