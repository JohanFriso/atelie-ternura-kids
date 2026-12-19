// Peças que as telas com várias "vistas" usam (Clientes e Produção): trocar de vista, o aviso no
// topo da tela, o "modo salvando" dos formulários, o botão de WhatsApp e os botões de imprimir.
// (A tela Vendas tem duas partes, "Vendas" e "Financeiro", que são vistas também; ela usa ainda o aviso e os botões de imprimir.)
//
// Cada tela é uma <section data-tela="nome"> do index.html, com um aviso <div id="nome-aviso"> e
// vários blocos <div data-vista="..."> dos quais só um aparece por vez.
import { h, icone } from "./dom.js";
import { linkDoWhatsApp } from "./formatos.js";

// A frase de "tudo certo" some sozinha depois deste tempo. A de erro fica: ela precisa ler e resolver.
const SEGUNDOS_DO_TUDO_CERTO = 6;

// Cria as peças de uma tela. `vistaInicial` é a vista que aparece quando ela abre.
// Quem chama guarda o objeto devolvido (`tela`) e usa tela.ir(), tela.avisar(), tela.salvando()...
export function criarTela(nome, vistaInicial) {
  const secao = document.querySelector(`[data-tela="${nome}"]`);
  const aviso = secao.querySelector(`#${nome}-aviso`);
  let relogioDoAviso = null; // o cronômetro que apaga o "tudo certo"; todo aviso novo (ou limpeza) cancela o anterior

  // Liga/desliga o "modo salvando": campos e botões ficam desativados (ninguém clica duas vezes).
  // O botão Salvar lembra o próprio nome ("Salvar", "Salvar pedido"...) para voltar a ele depois.
  // `enquanto` é o que o botão diz enquanto espera ("Salvando…", ou "Excluindo…" na janela de excluir cliente).
  function enviando(form, sim, enquanto = "Salvando…") {
    for (const elemento of form.elements) elemento.disabled = sim;
    const botao = form.querySelector('button[type="submit"]');
    botao.dataset.rotulo ??= botao.textContent;
    botao.textContent = sim ? enquanto : botao.dataset.rotulo;
  }

  const tela = {
    vista: vistaInicial, // qual das vistas está à mostra
    versao: 0, // sobe a cada troca de vista: respostas do banco que chegam atrasadas são descartadas

    // Troca a vista que está à mostra e leva o foco do teclado para o título dela.
    ir(nova) {
      tela.versao++;
      tela.vista = nova;
      for (const bloco of secao.querySelectorAll("[data-vista]")) bloco.hidden = bloco.dataset.vista !== nova;
      tela.limparAviso();
      window.scrollTo(0, 0); // a vista nova sempre começa de cima, para o botão "Voltar" (que fica acima do título) aparecer: o foco no título sozinho o deixaria escondido atrás da barra
      secao.querySelector(`[data-vista="${nova}"] [tabindex="-1"]`)?.focus();
    },

    // Aviso no topo da tela ("tudo certo" ou erro). `tipo` é "ok" ou "erro".
    // O "ok" some sozinho depois de uns segundos; o erro fica até ser resolvido.
    // `tentarDeNovo` (opcional) acrescenta o botão "Tentar de novo".
    avisar(tipo, texto, tentarDeNovo) {
      clearTimeout(relogioDoAviso); // um aviso novo não pode ser apagado pelo cronômetro do anterior
      aviso.className = `mensagem mensagem--${tipo}`;
      aviso.setAttribute("role", tipo === "erro" ? "alert" : "status"); // erro é lido na hora pelo leitor de tela
      aviso.replaceChildren(icone(tipo === "ok" ? "check" : "alerta"), h("span", {}, texto));
      if (tentarDeNovo) aviso.append(h("button", { class: "botao botao--contorno botao--pequeno", type: "button", onclick: tentarDeNovo }, "Tentar de novo"));
      aviso.hidden = false;
      aviso.scrollIntoView({ block: "nearest" }); // garante que ela veja, mesmo com a tela rolada
      if (tipo === "ok") relogioDoAviso = setTimeout(tela.limparAviso, SEGUNDOS_DO_TUDO_CERTO * 1000);
    },

    limparAviso() {
      clearTimeout(relogioDoAviso);
      aviso.hidden = true;
      aviso.replaceChildren();
    },

    // Um erro de carregamento some sozinho quando a nova tentativa dá certo.
    limparAvisoDeErro() {
      if (aviso.classList.contains("mensagem--erro")) tela.limparAviso();
    },

    // Roda `tarefa` (a ida ao banco) com o formulário em "modo salvando". Se der erro, a frase aparece
    // dentro do formulário, perto do botão Salvar, e o teclado volta para ele para ela tentar de novo.
    // `enquanto` (opcional) troca o "Salvando…" do botão (ex.: "Excluindo…").
    async salvando(form, caixaDeErro, tarefa, enquanto) {
      enviando(form, true, enquanto);
      try {
        await tarefa();
      } catch (erro) {
        enviando(form, false); // primeiro reativa (um botão desativado não aceita o foco)
        // Formulário dentro de uma janela que ela fechou com a tecla Esc enquanto esperava: a caixa de erro dele já não
        // está à vista, então a frase vai para o aviso do alto da tela (senão o erro se perderia sem ninguém ver).
        // (O navegador esvazia a janela só um pouco depois de fechá-la, por isso olhamos também se ela ainda está aberta.)
        const janela = form.closest("dialog");
        if (!form.isConnected || (janela && !janela.open)) return tela.avisar("erro", erro.message);
        caixaDeErro.querySelector("span").textContent = erro.message;
        caixaDeErro.hidden = false;
        form.querySelector('button[type="submit"]').focus();
        return;
      }
      enviando(form, false);
    },

    // Imprimir (recibo, ficha do pedido, relatório: js/impressao.js). Roda `tarefa` (que devolve uma frase de aviso ou null) com o botão
    // desativado: um clique só, porque os dados vêm do banco antes de a janela de impressão abrir. Erro e aviso aparecem no topo da tela.
    // Ao terminar, o teclado volta ao botão (desativado, ele tinha perdido o foco).
    async imprimindo(botao, tarefa) {
      botao.disabled = true;
      try {
        const aviso = await tarefa();
        if (aviso) tela.avisar("erro", aviso); // imprimiu, mas o papel saiu diferente do esperado (veja o js/identidade.js)
      } catch (erro) {
        tela.avisar("erro", erro.message);
      } finally {
        botao.disabled = false;
        if (botao.isConnected) botao.focus({ preventScroll: true });
      }
    },

    // WhatsApp: abre a conversa com a cliente no programa/navegador do computador. Não manda nenhuma mensagem
    // (com `mensagem`, o texto já vem escrito na conversa, mas quem aperta enviar é a pessoa).
    async whatsapp(telefone, mensagem = "") {
      try {
        // `window.__TAURI__.opener` é o plugin do Tauri que entrega o endereço ao navegador do Windows.
        await window.__TAURI__.opener.openUrl(linkDoWhatsApp(telefone, mensagem));
      } catch {
        tela.avisar("erro", "Não foi possível abrir o WhatsApp neste computador.");
      }
    },
  };
  return tela;
}
