// Ponto de partida do programa. Decide o que aparece na janela:
//   • ainda conferindo o login guardado → tela "Abrindo…" (rápido; sem internet pode levar uns 25 s);
//   • sem login → tela de Entrada;
//   • com login → o programa (barra com as abas + a tela escolhida).
import { banco, CHAVE_DO_LOGIN } from "./banco.js";
import { iniciarEntrada, limparEntrada, avisarLoginGuardado, focarEmail } from "./entrada.js";
import { mostrarClientes, resetarClientes } from "./clientes.js";
import { carregarRoupas, esquecerRoupas } from "./medidas.js";
import { mostrarConta, resetarConta } from "./conta.js";
import { iniciarCopias, mostrarCopia, pararCopias } from "./copia.js";
import { mostrarProducao, resetarProducao } from "./producao.js";
import { mostrarVendas, resetarVendas } from "./vendas.js";
import "./tema.js"; // só precisa rodar: liga os botões sol e lua da barra e a cor da barra de título
import "./atualizacao.js"; // só precisa rodar: procura versão nova ao abrir e mostra a faixa "Atualizar agora" (Etapa 12)

// Peças da página que vamos usar.
const telaCarregando = document.querySelector("#tela-carregando");
const telaEntrada = document.querySelector("#tela-entrada");
const programa = document.querySelector("#app");
const textoEmail = document.querySelector("#conta-email");
const botaoSair = document.querySelector("#botao-sair");

// ---------- Abas ----------
// O nome de cada tela aparece depois do "#" no endereço (#vendas, #producao...).
// Cada <section data-tela="..."> do index.html é uma tela.
const TELAS = ["vendas", "producao", "clientes", "conta"];
const TELA_INICIAL = "producao";

// Marcador rosa: o fundo da aba atual é um <span class="marcador"> à parte (está no index.html, dentro das abas) que DESLIZA
// até a aba nova em vez de pular. Aqui só medimos a aba atual (onde ela começa e quanto mede) e escrevemos isso nas
// propriedades --marca-x e --marca-largura; quem anima é o CSS (a duração, 450 ms, está em --duracao-marcador no styles.css).
const grupoDasAbas = document.querySelector(".abas");
let marcadorColocado = false; // só vira true depois da primeira medida, com as abas à vista

// `deslizar`: true quando ela trocou de aba (o marcador anda até a aba nova); false quando só o tamanho das abas mudou.
function posicionarMarcador(deslizar) {
  const atual = grupoDasAbas.querySelector('.aba[aria-current="page"]');
  if (!atual?.offsetWidth) {
    // Abas escondidas (antes do login) ou ainda sem aba atual: não há o que medir. A próxima medida conta como a primeira de novo.
    marcadorColocado = false;
    return;
  }
  // A primeira medida e os ajustes de tamanho acontecem "parados": o marcador aparece já no lugar certo, sem deslizar.
  const parado = !deslizar || !marcadorColocado;
  if (!parado) costurar(Math.sign(atual.offsetLeft - parseFloat(grupoDasAbas.style.getPropertyValue("--marca-x"))));
  if (parado) grupoDasAbas.classList.add("abas--parado");
  grupoDasAbas.style.setProperty("--marca-x", `${atual.offsetLeft}px`);
  grupoDasAbas.style.setProperty("--marca-largura", `${atual.offsetWidth}px`);
  if (parado) {
    void grupoDasAbas.offsetWidth; // ler o tamanho obriga o navegador a aplicar o "parado" agora, antes de a classe sair
    grupoDasAbas.classList.remove("abas--parado");
  }
  marcadorColocado = true;
}
// A costura (o tracejado rosa embaixo da barra) dá dois pontos na direção da aba nova, como a agulha andando: `direcao` 1 = para a
// direita, -1 = para a esquerda, 0 = não anda. Anima só a posição do desenho do tracejado (uma faixa de 3 px). Se ela trocar de aba no
// meio, a costura continua de onde está, sem pular: lê a posição de agora antes de começar o passo novo.
const barra = document.querySelector(".barra");
const PONTO_DA_COSTURA = 18; // um ponto + um vão, em px: o mesmo 10px + 8px do repeating-linear-gradient do .barra::after
let passoDaCostura = null;
function costurar(direcao) {
  if (!direcao || !barra) return;
  const de = (parseFloat(getComputedStyle(barra, "::after").backgroundPositionX) || 0) % PONTO_DA_COSTURA; // o desenho se repete a cada ponto
  passoDaCostura?.cancel();
  const css = getComputedStyle(document.documentElement);
  passoDaCostura = barra.animate(
    [{ backgroundPosition: `${de}px 0, 0 0` }, { backgroundPosition: `${de + direcao * 2 * PONTO_DA_COSTURA}px 0, 0 0` }],
    { duration: parseFloat(css.getPropertyValue("--duracao-marcador")), easing: css.getPropertyValue("--suavizar").trim(), pseudoElement: "::after", fill: "forwards" },
    // fill "forwards": a costura fica onde o passo terminou (sem voltar ao zero, o que daria um pulinho se o passo começou no meio)
  );
}

// As abas mudam de tamanho sem ela clicar em nada: quando o programa aparece depois do login (antes elas estavam escondidas e
// mediam zero) e quando a fonte do programa termina de carregar. Nesses casos o marcador acompanha na hora, sem deslizar.
new ResizeObserver(() => posicionarMarcador(false)).observe(grupoDasAbas);

// Mostra só a tela pedida e marca a aba dela como a atual.
function mostrarTela() {
  const pedida = location.hash.slice(1); // "#conta" vira "conta"
  const nome = TELAS.includes(pedida) ? pedida : TELA_INICIAL;

  for (const secao of document.querySelectorAll("[data-tela]")) {
    secao.hidden = secao.dataset.tela !== nome;
  }
  for (const aba of document.querySelectorAll(".aba")) {
    if (aba.getAttribute("href") === `#${nome}`) aba.setAttribute("aria-current", "page");
    else aba.removeAttribute("aria-current");
  }
  posicionarMarcador(true); // o marcador rosa desliza até a aba nova
  animarChegada(nome);

  // Cada tela que busca dados no banco é avisada quando passa a aparecer (só com login: sem ele
  // o banco recusa tudo): Vendas, Produção, Clientes e Minha conta.
  if (estavaLogado && nome === "vendas") mostrarVendas();
  if (estavaLogado && nome === "producao") mostrarProducao();
  if (estavaLogado && nome === "clientes") mostrarClientes();
  if (estavaLogado && nome === "conta") {
    mostrarConta();
    mostrarCopia(); // o cartão "Cópia de segurança" fica na mesma tela
  }
}

// Redesign: o conteúdo da tela que aparece chega subindo 8 px e clareando, um bloco depois do outro (30 ms entre eles). É curto
// (240 ms, o --chegada do styles.css) porque ela troca de aba muitas vezes por dia. Clicar de novo antes de terminar recomeça do
// jeito que está, sem pular. O bloco do quadro de Produção só clareia (sem subir): os cartões dele medem a própria posição para
// deslizar entre as colunas (js/animacoes.js), e o quadro andando junto atrapalharia a medida.
function animarChegada(nome) {
  const secao = document.querySelector(`[data-tela="${nome}"]`);
  const vista = secao.querySelector(":scope > [data-vista]:not([hidden])") ?? secao;
  // Blocos pequenos pesam menos ao animar (cada um vira uma "camada" que o navegador desenha à parte): a grade de Minha conta entra
  // cartão por cartão, e a lista de clientes fica de fora (na primeira vez ela já chega item por item, pelo js/clientes.js).
  const blocos = [...vista.children]
    .filter((bloco) => !bloco.hidden && !bloco.matches(".lista"))
    .flatMap((bloco) => (bloco.matches(".conta") ? [...bloco.querySelectorAll(":scope > * > *")].filter((cartao) => !cartao.hidden) : [bloco]))
    .slice(0, 6); // os de baixo já estão fora da vista
  blocos.forEach((bloco, ordem) => {
    for (const animacao of bloco.getAnimations()) if (animacao.id === "chegada") animacao.cancel();
    const comQuadro = bloco.matches(".quadro") || bloco.querySelector(".quadro");
    const de = comQuadro ? { opacity: 0 } : { opacity: 0, transform: "translateY(8px)" };
    const para = comQuadro ? { opacity: 1 } : { opacity: 1, transform: "none" };
    bloco.animate([de, para], { id: "chegada", duration: 240, delay: ordem * 30, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" });
  });
}

// Clicar numa aba muda o "#" do endereço, e este evento avisa que ele mudou.
window.addEventListener("hashchange", mostrarTela);

// ---------- Login: qual das duas telas mostrar ----------
let estavaLogado = null; // null = ainda não sabemos (o Supabase está lendo o login guardado)

function aplicarSessao(sessao) {
  const logado = Boolean(sessao);
  if (logado) textoEmail.textContent = sessao.user.email ?? "";

  // O Supabase avisa também quando só renovou o crachá do login: aí nada muda na tela.
  if (logado === estavaLogado) return;
  estavaLogado = logado;

  telaCarregando.hidden = true; // já sabemos se há login ou não: a tela "Abrindo…" sai de cena
  telaEntrada.hidden = logado;
  programa.hidden = !logado;
  limparEntrada(); // zera os campos: a senha digitada não fica esperando na tela

  if (logado) {
    mostrarTela();
    iniciarCopias(); // a cópia de segurança do dia (só roda se ainda não houve uma hoje); só entra aqui uma vez por login
    carregarRoupas(); // a lista de "Tipo de roupas" da ficha de medidas (sem internet, vale a padrão e tenta de novo depois)
  } else {
    resetarClientes(); // os dados das clientes e dos pedidos não ficam esperando na tela depois que ela sai
    resetarProducao();
    resetarVendas();
    resetarConta();
    esquecerRoupas(); // a lista de roupas é da conta que saiu
    pararCopias();
    location.hash = TELA_INICIAL; // no próximo login ela cai na Produção, não na tela de onde saiu
    focarEmail();
    // Ainda há um login guardado? Então ele só não pôde ser confirmado (quase sempre: sem internet
    // ao abrir o programa). O Supabase tenta de novo sozinho, a cada minuto ou dois; quando conseguir,
    // esta função roda de novo e o programa abre sem ela digitar nada.
    if (localStorage.getItem(CHAVE_DO_LOGIN)) avisarLoginGuardado();
  }
}

// O Supabase chama esta função quando o programa abre (com o login guardado, se houver), quando
// ela entra, quando ela sai e quando o login é renovado. Ela é o "porteiro" do programa.
banco.auth.onAuthStateChange((evento, sessao) => aplicarSessao(sessao));

iniciarEntrada();

// ---------- Botão Sair (Minha conta) ----------
botaoSair.addEventListener("click", () => {
  // scope "local" = sai só neste computador. O Supabase apaga o login guardado ANTES de avisar o
  // servidor: mesmo sem internet ela sai. Ele então avisa o main.js (evento SIGNED_OUT) e a tela
  // de Entrada volta sozinha.
  banco.auth.signOut({ scope: "local" });
});

// ---------- Arquivo largado em cima da janela ----------
// Se ela largar uma foto ou um PDF na janela, o Windows abriria o arquivo no lugar das telas (e não há
// botão "voltar"). O Tauri impedia isso, mas ele precisou soltar o arrastar (`dragDropEnabled: false`
// no tauri.conf.json, para o quadro de produção aceitar o arrastar dos cartões); então recusamos aqui.
// Arrastar um cartão não passa por aqui: o cartão não carrega arquivo.
function recusarArquivoSolto(evento) {
  if (!evento.dataTransfer?.types.includes("Files")) return;
  evento.preventDefault(); // sem isto o navegador abriria o arquivo
  evento.dataTransfer.dropEffect = "none"; // o ponteiro mostra "proibido" em vez de "copiar"
}
// O navegador decide se aceita o que está sendo arrastado já no dragenter, e depois a cada dragover.
for (const tipo of ["dragenter", "dragover", "drop"]) window.addEventListener(tipo, recusarArquivoSolto);

// ---------- Versão do programa ----------
// `window.__TAURI__` só existe dentro da janela do Tauri (ligado por `withGlobalTauri` no
// tauri.conf.json). Num navegador comum ele não existe e a linha da versão fica vazia.
const perguntarVersao = window.__TAURI__?.app?.getVersion;
if (perguntarVersao) {
  // getVersion() demora um instante, então devolve uma "promessa": o .then diz o que fazer
  // quando a resposta chegar.
  perguntarVersao().then((versao) => {
    document.querySelector("#versao").textContent = `Versão ${versao}`;
    // A versão também vai na barra de título da janela: dá para ver de relance qual versão está aberta (pedido do Johan,
    // para conferir as atualizações). Precisa da permissão core:window:allow-set-title em capabilities/default.json.
    window.__TAURI__?.window?.getCurrentWindow().setTitle(`Ateliê Ternura Kids — versão ${versao}`)?.catch(() => {});
  });
}
