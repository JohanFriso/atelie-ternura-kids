// Animações dos cartões do quadro de Produção: o cartão que muda de coluna DESLIZA até o lugar novo, o pedido que acabou de
// ser criado CHEGA aparecendo aos poucos e o corpo do cartão ABRE e FECHA quando ela usa a setinha de minimizar. (Os outros
// movimentos do programa, o fundo rosa das abas e o círculo do tema, são só CSS: veja .marcador e .tema no styles.css.)
//
// Ao chegar na coluna nova, o cartão dá um brilho rápido na cor dela; na coluna Entregue, solta também uns confeitos (redesign).
//
// O deslize usa uma técnica chamada FLIP. O quadro é desenhado de novo do zero a cada mudança, então os cartões já nascem no lugar
// certo; para parecer que andaram, fazemos assim:
//   1) ANTES de desenhar, anotamos onde cada cartão está (anotarPosicoes);
//   2) DEPOIS de desenhar, vemos quanto cada um se mexeu, e o animate() o leva do lugar antigo até o novo (animarCartoes).
// No deslize e na chegada só `transform` e `opacity` são animados: o navegador faz isso sem refazer o layout da página, então é leve.
//
// Minimizar é diferente: o corpo do cartão (tudo menos o nome e a data) tem de encolher DE VERDADE, para os cartões de baixo subirem
// junto, no mesmo ritmo. Por isso deslizarCorpo anima a altura. Isso refaz o layout a cada quadro, mas é um cartão só, por 450 ms.
//
// O tempo e as curvas não ficam aqui: vêm dos tokens do styles.css (:root), os mesmos do fundo rosa das abas. Para mudar o tempo
// de tudo, é só mexer em --duracao-marcador.
//
// Estas animações NÃO olham a opção "Efeitos de animação" do Windows: o Johan quis que elas sempre aconteçam. O comentário sobre
// movimento, no começo do styles.css, explica como voltar atrás.

// Lê do styles.css a duração (o token está em milissegundos) e a curva. `curva` = o nome do token: "--suavizar" ou "--entrada".
function tempo(curva) {
  const css = getComputedStyle(document.documentElement);
  return { duration: parseFloat(css.getPropertyValue("--duracao-marcador")), easing: css.getPropertyValue(curva).trim() };
}

// Onde o cartão está, de dois jeitos: na PÁGINA (x, y: não muda quando a página rola) e na JANELA (telaX, telaY: onde ela o vê agora).
// Os dois servem porque a página pode rolar entre a anotação e a animação (o teclado vai ao botão do cartão e a página rola até ele).
// Devolve null quando a tela está escondida (outra aba aberta): lá tudo mede zero.
function lerPosicao(cartao) {
  const { left, top, width } = cartao.getBoundingClientRect();
  return width ? { x: left + window.scrollX, y: top + window.scrollY, telaX: left, telaY: top } : null;
}

// Passo 1, ANTES de desenhar o quadro de novo: onde cada cartão está agora. Devolve { número do pedido → posição }.
export function anotarPosicoes(quadro) {
  const posicoes = new Map();
  for (const cartao of quadro.querySelectorAll("[data-pedido]")) {
    const posicao = lerPosicao(cartao);
    if (posicao) posicoes.set(cartao.dataset.pedido, posicao);
  }
  return posicoes;
}

// Passo 2, DEPOIS de desenhar: cada cartão que mudou de lugar desliza do lugar de antes até o de agora.
// `idNovo` é o pedido que acabou de ser criado: o cartão dele não desliza, chega aparecendo.
// Devolve true se o cartão do pedido novo estava no quadro (e já está chegando).
export function animarCartoes(quadro, antes, idNovo) {
  const cartoes = [...quadro.querySelectorAll("[data-pedido]")];
  let agora = cartoes.map(lerPosicao); // primeiro lê todas as posições e só depois mexe (alternar as duas coisas faz o navegador refazer o layout a cada cartão)
  let achouONovo = false;

  // Se o cartão que mudou de coluna ficou fora da janela (o lugar dele na coluna nova pode estar lá embaixo), a página rola até ele, para ela ver
  // para onde ele foi. Com os botões isso já aconteceu (o teclado foi ao botão do cartão); ao arrastar, não: aqui é a vez. Depois de rolar,
  // as posições na janela mudaram, então são lidas de novo.
  const viajante = cartoes.find((cartao, i) => agora[i] && antes.has(cartao.dataset.pedido) && Math.abs(antes.get(cartao.dataset.pedido).x - agora[i].x) >= 1);
  if (viajante) {
    viajante.scrollIntoView({ block: "nearest" });
    agora = cartoes.map(lerPosicao);
  }

  cartoes.forEach((cartao, i) => {
    if (!agora[i]) return; // tela escondida: nada para animar
    const id = cartao.dataset.pedido;
    if (id === idNovo) {
      achouONovo = true;
      chegar(cartao);
      return;
    }
    const antigo = antes.get(id);
    if (!antigo) return; // não estava no quadro antes (ele acabou de carregar): aparece sem animar
    // O cartão que mudou de coluna é o que ela mexeu: ele sai de onde ela o VIU, na janela. (Se o lugar novo ficava fora da tela, a página
    // rolou até lá; contando pela página, o cartão entraria varrendo a tela de cima a baixo.) Os outros só se ajeitam, e contam pela página.
    const mudouDeColuna = Math.abs(antigo.x - agora[i].x) >= 1;
    const dx = antigo.x - agora[i].x;
    const dy = mudouDeColuna ? antigo.telaY - agora[i].telaY : antigo.y - agora[i].y;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return; // ficou onde estava: é o caso de quase todos os cartões, a cada vez que o quadro é desenhado
    deslizar(cartao, dx, dy, mudouDeColuna);
  });
  return achouONovo;
}

// O cartão já está no lugar novo. A animação o coloca no lugar de antes (deslocado por dx e dy) e o leva de volta ao lugar dele.
function deslizar(cartao, dx, dy, mudouDeColuna) {
  // Quem muda de coluna passa por cima dos outros cartões, que também estão deslizando (uns para cima, outros para baixo).
  if (mudouDeColuna) cartao.classList.add("pedido--viajando");
  const animacao = cartao.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], tempo("--suavizar"));
  animacao.onfinish = () => {
    cartao.classList.remove("pedido--viajando");
    if (!mudouDeColuna) return;
    // Chegou na coluna nova: um brilho rápido na cor dela. E, se a coluna é a Entregue, uma chuvinha de confeitos (o momento de festa).
    brilhar(cartao);
    if (cartao.closest("[data-etapa]")?.dataset.etapa === "entregue") soltarConfeitos(cartao);
  };
}

// O brilho: um anel na cor da coluna (o ::after do cartão, no styles.css) acende e apaga uma vez. Só a transparência dele é animada,
// que é leve. Se o cartão for desenhado de novo no meio, o brilho some junto com o cartão velho.
function brilhar(cartao) {
  cartao.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 900, easing: "ease-out", pseudoElement: "::after" });
}

// Os confeitos: 9 bolinhas e tirinhas nas cores da paleta saem do alto do cartão, sobem um pouco, caem e somem (cerca de 1 segundo).
// Ficam numa camada à parte, presa à janela (position: fixed), para nenhuma coluna cortá-las; a camada é apagada no fim.
// Sorteio fixo (não aleatório): a festa é sempre bonita do mesmo jeito.
const CORES_DOS_CONFEITOS = ["--rosa", "--menta", "--lima", "--lilas", "--primaria"]; // sem o manteiga: sobre o cartão branco ele sumia
const VOO_DOS_CONFEITOS = [
  [-70, -60, -200], [-45, -85, 160], [-20, -70, -120], [5, -95, 220], [30, -75, -180],
  [55, -90, 140], [80, -55, -240], [-60, -40, 200], [65, -45, -150],
]; // [para o lado, para cima, giro em graus] de cada um

function soltarConfeitos(cartao) {
  const { left, top, width } = cartao.getBoundingClientRect();
  const camada = document.createElement("div");
  camada.className = "festa";
  camada.setAttribute("aria-hidden", "true");
  camada.style.setProperty("left", `${left + width / 2}px`);
  camada.style.setProperty("top", `${top + 16}px`);
  const voos = VOO_DOS_CONFEITOS.map(([x, y, giro], i) => {
    const confeito = document.createElement("span");
    confeito.className = i % 3 === 1 ? "festa__confeito festa__confeito--tira" : "festa__confeito";
    confeito.style.setProperty("background", `var(${CORES_DOS_CONFEITOS[i % CORES_DOS_CONFEITOS.length]})`);
    camada.append(confeito);
    return confeito.animate(
      [
        { transform: "translate(0, 0) rotate(0deg) scale(0.4)", opacity: 1 },
        { transform: `translate(${x}px, ${y}px) rotate(${giro / 2}deg) scale(1)`, opacity: 1, offset: 0.4, easing: "ease-in" },
        { transform: `translate(${x * 1.3}px, ${y + 110}px) rotate(${giro}deg) scale(0.9)`, opacity: 0 },
      ],
      { duration: 950 + (i % 4) * 60, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    ).finished;
  });
  document.body.append(camada);
  Promise.allSettled(voos).then(() => camada.remove());
}

// O pedido novo: começa transparente, um pouco menor e mais para baixo, e chega ao lugar dele (curva de quem ENTRA na tela).
function chegar(cartao) {
  cartao.scrollIntoView({ block: "nearest" }); // se o lugar dele estiver fora da janela, a página rola até lá (antes de começar, para ela ver a chegada)
  cartao.animate([{ opacity: 0, transform: "translateY(1.5rem) scale(0.96)" }, { opacity: 1, transform: "none" }], tempo("--entrada"));
}

// A setinha do cartão: abre (`abrir` verdadeiro) ou fecha o corpo do cartão, que é a parte de baixo dele, com um deslize. A altura vai até
// zero (ou volta ao tamanho de verdade), o recuo de cima some junto (senão sobraria uma faixa no fim) e o conteúdo esmaece. Os cartões de
// baixo sobem e descem com ele, porque a altura é de verdade. Se ela clicar de novo no meio do deslize, o novo parte de onde o corpo está.
export function deslizarCorpo(corpo, abrir) {
  const vazio = { height: "0px", paddingTop: "0px", opacity: 0 };
  // De onde parte: o que se vê agora. O corpo escondido conta como "vazio"; no meio de um deslize, vale o tamanho daquele instante.
  const agora = getComputedStyle(corpo);
  const de = corpo.hidden ? vazio : { height: `${corpo.getBoundingClientRect().height}px`, paddingTop: agora.paddingTop, opacity: agora.opacity };
  corpo.getAnimations().forEach((animacao) => animacao.cancel()); // o corpo volta ao tamanho natural, e o fim de uma animação cancelada não dispara
  corpo.hidden = false; // precisa estar na tela para ser medido e animado
  const cheio = { height: `${corpo.getBoundingClientRect().height}px`, paddingTop: getComputedStyle(corpo).paddingTop, opacity: 1 };
  corpo.classList.add("pedido__corpo--deslizando"); // enquanto desliza, o que passa da altura fica cortado (veja o styles.css)
  // fill "forwards" segura o último quadro até o fim ser tratado abaixo; sem isso, o corpo piscaria no tamanho cheio antes de sumir.
  const animacao = corpo.animate(abrir ? [de, cheio] : [de, vazio], { ...tempo("--suavizar"), fill: "forwards" });
  animacao.onfinish = () => {
    corpo.hidden = !abrir;
    animacao.cancel();
    corpo.classList.remove("pedido__corpo--deslizando");
  };
}
