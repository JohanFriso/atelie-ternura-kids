// Editor da lista de materiais de um pedido: uma linha por material (nome + valor) e o total embaixo.
// Usado em dois lugares: no formulário "Novo pedido" e na janela "Editar materiais" do cartão.
import { h, icone } from "./dom.js";
import { marcarCampo } from "./formulario.js";
import { centavos, emReais, formatarReais, formatarValor, lerReais } from "./formatos.js";

// Monta o editor dentro de `raiz` (uma <div>) e devolve os controles dele. Começa sem nenhuma linha.
export function montarEditorDeMateriais(raiz) {
  const linhas = []; // cada linha: { caixa, nome, valor, remover } (as peças dela na tela)

  const titulos = h("div", { class: "material material--titulo", "aria-hidden": "true" }, h("span", {}, "Material"), h("span", {}, "Valor (R$)"));
  const vazio = h("p", { class: "suave" }, "Nenhum material ainda.");
  const lista = h("div", { class: "materiais" });
  const textoDoTotal = h("span", {});
  const adicionar = h(
    "button",
    { class: "botao botao--contorno botao--pequeno", type: "button", onclick: () => novaLinha().nome.focus() },
    icone("mais"),
    "Adicionar material",
  );
  raiz.replaceChildren(
    titulos,
    vazio,
    lista,
    h("div", {}, adicionar),
    h("p", { class: "materiais__total" }, h("span", {}, "Total de materiais"), textoDoTotal),
  );

  // O total é só o que já está digitado direito; campo com problema conta como zero até ela corrigir.
  function totalEmCentavos() {
    return linhas.reduce((soma, linha) => soma + (lerReais(linha.valor.value).centavos ?? 0), 0);
  }

  function atualizar() {
    titulos.hidden = linhas.length === 0;
    vazio.hidden = linhas.length > 0;
    textoDoTotal.textContent = formatarReais(totalEmCentavos());
    // A numeração muda quando uma linha sai: o leitor de tela lê "Material 2", "Valor do material 2"...
    linhas.forEach((linha, i) => {
      linha.nome.setAttribute("aria-label", `Material ${i + 1}`);
      linha.valor.setAttribute("aria-label", `Valor do material ${i + 1}`);
      linha.remover.setAttribute("aria-label", `Remover material ${i + 1}`);
    });
  }

  function novaLinha(nome = "", valor = "") {
    const entradaNome = h("input", { class: "campo__entrada", type: "text", maxlength: "120", autocomplete: "off", placeholder: "Ex.: Tule francês" });
    // type="text" porque ela digita vírgula; inputmode="decimal" abre o teclado de números no tablet.
    const entradaValor = h("input", { class: "campo__entrada", type: "text", inputmode: "decimal", maxlength: "12", autocomplete: "off", placeholder: "0,00", oninput: atualizar });
    entradaNome.value = nome;
    entradaValor.value = valor;
    const linha = { nome: entradaNome, valor: entradaValor };
    linha.remover = h("button", { class: "botao botao--discreto", type: "button", onclick: () => remover(linha) }, icone("excluir"), "Remover");
    // Cada campo fica num bloco .campo com um parágrafo .campo__dica (escondido), onde aparece a frase de erro.
    linha.caixa = h(
      "div",
      { class: "material" },
      h("div", { class: "campo" }, entradaNome, h("p", { class: "campo__dica", hidden: true })),
      h("div", { class: "campo" }, entradaValor, h("p", { class: "campo__dica", hidden: true })),
      linha.remover,
    );
    linhas.push(linha);
    lista.append(linha.caixa);
    atualizar();
    return linha;
  }

  function remover(linha) {
    const posicao = linhas.indexOf(linha);
    linhas.splice(posicao, 1);
    linha.caixa.remove();
    atualizar();
    // O botão que ela apertou saiu da tela: o teclado vai para a linha que ocupou o lugar (ou para "Adicionar").
    const vizinha = linhas[posicao] ?? linhas.at(-1);
    (vizinha?.nome ?? adicionar).focus();
  }

  function limpar() {
    linhas.length = 0;
    lista.replaceChildren();
    atualizar();
  }

  return {
    // Põe na tela os materiais que vieram do banco: [{ nome, valor }]. (Substitui o que estava digitado.)
    preencher(materiais) {
      limpar();
      for (const material of materiais) novaLinha(material.nome, formatarValor(centavos(material.valor)));
    },

    limpar,

    totalEmCentavos,

    // Confere o que foi digitado e monta a lista para o banco: [{ nome, valor }] (valor em reais).
    // Linha totalmente em branco é ignorada. Com problema, os campos ficam marcados com a frase
    // e `erro` vem true. Devolve { materiais, erro }.
    ler() {
      const materiais = [];
      let erro = false;
      for (const linha of linhas) {
        marcarCampo(linha.nome, false);
        marcarCampo(linha.valor, false);
        const nome = linha.nome.value.trim();
        const texto = linha.valor.value.trim();
        if (!nome && !texto) continue;

        const { centavos: cents, erro: frase } = lerReais(texto);
        let ruim = false; // esta linha tem problema?
        if (!nome) {
          marcarCampo(linha.nome, true, "Digite o nome do material.");
          ruim = true;
        }
        if (frase || cents === null) {
          marcarCampo(linha.valor, true, frase || "Digite o valor.");
          ruim = true;
        }
        if (ruim) erro = true;
        else materiais.push({ nome, valor: emReais(cents) });
      }
      return { materiais, erro };
    },
  };
}
