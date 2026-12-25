// Janela de confirmação ("Excluir a Camila?"), antes de qualquer coisa que apaga dados.
// Usa o <dialog> do navegador, que já prende o teclado dentro da janela e fecha com a tecla Esc.
const janela = document.querySelector("#dialogo");
const titulo = document.querySelector("#dialogo-titulo");
const texto = document.querySelector("#dialogo-texto");
const textoDoBotao = document.querySelector("#dialogo-confirmar-texto");
const botaoConfirmar = document.querySelector("#dialogo-confirmar");
const iconeDoBotao = botaoConfirmar.querySelector("use");

// Quem está esperando a resposta (a função que "entrega" true ou false a quem chamou confirmar()).
let esperando = null;

// Entrega a resposta NA HORA do clique e fecha a janela. Não dependemos do evento "close" do navegador
// para decidir: ele chega um pouco depois e, se ela abrisse outra janela logo em seguida, o aviso
// atrasado da primeira poderia ser confundido com a resposta da segunda.
function responder(resposta) {
  const entregar = esperando;
  esperando = null;
  janela.close();
  entregar?.(resposta);
}

document.querySelector("#dialogo-voltar").addEventListener("click", () => responder(false));
botaoConfirmar.addEventListener("click", () => responder(true));
// Tecla Esc: conta como "voltar". Quem fecha somos nós, e não o navegador: com outra janela aberta por baixo (js/janela.js), um Esc
// só dele poderia fechar as duas de uma vez.
janela.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape") return;
  evento.preventDefault();
  responder(false);
});
// Fechada de outro jeito. (Se a janela estiver aberta de novo, este aviso é de uma janela anterior e é ignorado.)
janela.addEventListener("close", () => {
  if (!janela.open) responder(false);
});

// Mostra a janela e devolve uma "promessa": true se ela confirmou, false se voltou (ou apertou Esc).
// Uso:  if (await confirmar({ titulo: "Excluir a Camila?", texto: "…", rotulo: "Sim, excluir" })) { … }
// `perigo: false` é para confirmar algo que NÃO apaga nada (ex.: "Marcar como quitado"): o botão
// fica rosa, com um "✓", em vez do vermelho com a lixeira (o vermelho é só para quem apaga ou cancela).
// `icone` (opcional) troca o desenho do botão: o nome de um ícone do index.html (ex.: "alerta" em "Cancelar a venda").
export function confirmar({ titulo: pergunta, texto: explicacao, rotulo, perigo = true, icone }) {
  titulo.textContent = pergunta;
  texto.textContent = explicacao;
  textoDoBotao.textContent = rotulo;
  botaoConfirmar.classList.toggle("botao--perigo", perigo);
  iconeDoBotao.setAttribute("href", `#i-${icone ?? (perigo ? "excluir" : "check")}`);
  return new Promise((resolver) => {
    esperando = resolver;
    janela.showModal(); // o foco começa em "Voltar", o botão seguro
  });
}

// Fica de olho no que ela digita (ou escolhe) dentro de `raiz`, para não jogar fora sem perguntar. Devolve:
//   zerar()     chame ao abrir o formulário: nada foi digitado ainda;
//   digitou()   true se algo foi digitado desde então;
//   podeSair()  promessa: true se nada foi digitado ou se ela confirmou que quer descartar.
export function vigiarDigitacao(raiz) {
  let digitou = false;
  raiz.addEventListener("input", () => (digitou = true));
  return {
    zerar: () => (digitou = false),
    digitou: () => digitou,
    podeSair: async () =>
      !digitou || confirmar({ titulo: "Descartar o que você digitou?", texto: "O que foi digitado aqui ainda não foi salvo.", rotulo: "Sim, descartar" }),
  };
}
