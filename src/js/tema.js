// Tema claro ou escuro: os dois botões (sol e lua) da barra do topo.
//
// Como funciona: o tema é o atributo `data-tema="escuro"` na tag <html>. Sem o atributo, vale o claro. É o styles.css
// que troca as cores quando o atributo existe (bloco `:root[data-tema="escuro"]`). A escolha fica guardada neste
// computador (localStorage), e o js/tema-inicial.js a aplica antes da página aparecer.
//
// A barra de título da janela (a faixa de cima, com o X) é do Windows, não da página: pedimos a ela, pelo Tauri, que
// acompanhe o tema. Se o pedido falhar (num navegador comum não existe Tauri), a página continua trocando de cor normalmente.
const CHAVE_DO_TEMA = "ternura-tema";

const botoes = document.querySelectorAll("[data-tema-botao]");
let temaPedido; // o último tema clicado (veja os cliques rápidos, lá embaixo)

// Aplica o tema na página, marca o botão certo e avisa a janela.
function aplicarTema(tema) {
  const escuro = tema === "escuro";
  if (escuro) document.documentElement.dataset.tema = "escuro";
  else delete document.documentElement.dataset.tema;

  for (const botao of botoes) {
    // aria-pressed: o leitor de tela diz qual dos dois está ligado (a cor do botão é só para quem enxerga).
    botao.setAttribute("aria-pressed", String(botao.dataset.temaBotao === (escuro ? "escuro" : "claro")));
  }

  // `window.__TAURI__` só existe dentro da janela do Tauri (ligado por `withGlobalTauri` no tauri.conf.json).
  // A permissão para isto está em src-tauri/capabilities/default.json ("core:window:allow-set-theme").
  try {
    window.__TAURI__?.window?.getCurrentWindow().setTheme(escuro ? "dark" : "light")?.catch(() => {});
  } catch {
    // Sem Tauri: só a página muda de tema.
  }
}

// Redesign: o ícone escolhido gira para o lugar. O sol dá um quarto de volta (os raios giram), a lua balança de lado. Começam pequenos
// e crescem. Só no clique que troca de tema (clicar no que já está valendo não faz nada). Um clique no meio do giro começa outro.
function girarIcone(botao, tema) {
  const icone = botao.querySelector(".icone");
  const css = getComputedStyle(document.documentElement);
  const de = tema === "escuro" ? "rotate(-40deg) scale(0.6)" : "rotate(-90deg) scale(0.6)";
  icone?.animate([{ transform: de }, { transform: "none" }], { duration: parseFloat(css.getPropertyValue("--duracao-marcador")), easing: css.getPropertyValue("--solta").trim() });
}

for (const botao of botoes) {
  botao.addEventListener("click", () => {
    const tema = botao.dataset.temaBotao;
    if (botao.getAttribute("aria-pressed") !== "true") girarIcone(botao, tema);
    try {
      localStorage.setItem(CHAVE_DO_TEMA, tema);
    } catch {
      // Sem como guardar: o tema vale até fechar o programa.
    }
    // Redesign: a troca de cores passa de uma imagem para a outra suavemente (a "view transition" do navegador; as regras de
    // tempo estão no styles.css, perto do .tema). Sem esse recurso, a troca é na hora, como antes.
    // Cliques rápidos ("escuro" e logo "claro"): o navegador pula a troca anterior, mas ainda a roda, e não garante a ordem.
    // Por isso a troca aplica sempre o ÚLTIMO tema clicado (temaPedido), qualquer que seja a ordem: o fim é sempre o último.
    temaPedido = tema;
    if (document.startViewTransition) {
      // O catch só cala o aviso de "transição pulada" que o navegador escreve no console nesses cliques rápidos.
      document.startViewTransition(() => aplicarTema(temaPedido)).ready.catch(() => {});
    } else aplicarTema(tema);
  });
}

// Ao abrir: o tema que o tema-inicial.js já aplicou (ou o claro) passa a valer também para os botões e para a barra de título.
aplicarTema(document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro");
