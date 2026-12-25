// Janela com conteúdo próprio (a ficha "Ver medidas", a lista de materiais do pedido, o "Excluir cliente" com a lista dos pedidos).
// É um <dialog> do navegador, como o de confirmação (js/dialogo.js): prende o teclado dentro dela,
// escurece o fundo, fecha com a tecla Esc e devolve o foco para o botão que a abriu.
import { vigiarDigitacao } from "./dialogo.js";
import { h } from "./dom.js";

const janela = document.querySelector("#janela");
const titulo = document.querySelector("#janela-titulo");
const corpo = document.querySelector("#janela-corpo");
const digitacao = vigiarDigitacao(corpo);
let perguntarNoEsc = true; // o `perguntar` da janela que está aberta

// Esc com algo digitado: pergunta antes. (No keydown, e não no "cancel" do <dialog>: o navegador deixa de respeitar o "não feche" do
// "cancel" quando o Esc se repete.) Durante a gravação, com o botão Salvar desativado, o Esc segue como sempre foi.
janela.addEventListener("keydown", async (evento) => {
  if (evento.key !== "Escape" || !perguntarNoEsc || !digitacao.digitou() || corpo.querySelector('button[type="submit"]:disabled')) return;
  evento.preventDefault();
  if (await digitacao.podeSair()) janela.close();
});

// Abre a janela. `montar(conteudo, fechar)` escreve o que vai dentro: `conteudo` é uma <div> nova,
// só desta abertura (uma resposta atrasada que chegue depois de a janela fechar escreve numa <div>
// solta e não estraga a próxima janela); `fechar()` fecha a janela na hora (depois de salvar). Como ação de um botão
// (`onclick: fechar`, o "Cancelar"), ela antes pergunta se pode descartar o que foi digitado; o Esc faz o mesmo.
// `perguntar: false` = o que se digita ali não é um dado a guardar (a palavra que confirma a exclusão).
// Uso:  abrirJanela("Medidas de Helena", (conteudo, fechar) => { conteudo.append(...); });
export function abrirJanela(nome, montar, { perguntar = true } = {}) {
  titulo.textContent = nome;
  const conteudo = h("div", { class: "pilha" });
  corpo.replaceChildren(conteudo);
  montar(conteudo, async (clique) => {
    if (!clique || !perguntar || (await digitacao.podeSair())) janela.close();
  });
  digitacao.zerar();
  perguntarNoEsc = perguntar;
  janela.showModal();
  janela.scrollTop = 0; // janela alta e rolada na vez anterior: começa de cima
}

// Fechou (botão ou Esc): esvazia o conteúdo, nada fica escondido esperando. O aviso "close" do navegador chega um pouco
// depois do fechamento: se uma janela nova já foi aberta nesse meio tempo, ele é de uma janela antiga e não esvazia a nova.
janela.addEventListener("close", () => {
  if (!janela.open) corpo.replaceChildren();
});
