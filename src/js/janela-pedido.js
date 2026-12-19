// A janela "Editar pedido" do cartão da Produção: corrige o produto, a quantidade, o valor total, a forma de pagamento, o prazo
// e a lista de pagamentos (valor + data, uma linha por pagamento, como a lista de materiais). Quem é o pedido (cliente e criança)
// não muda aqui: se está errado, cancela e refaz.
// A conferência do que foi digitado está em js/pedidos.js (conferirEdicaoDoPedido); aqui se monta a tela e se grava.
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { esperar } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { abrirJanela } from "./janela.js";
import { centavos, formatarReais, formatarValor, hoje, lerReais } from "./formatos.js";
import { montarEditorDeMateriais } from "./materiais.js";
import { NOME_DA_FORMA, conferirEdicaoDoPedido, conferirProdutoNovo } from "./pedidos.js";

// Um campo = um bloco .campo com a frase de erro embaixo (é o que o marcarCampo espera).
export const campo = (rotulo, entrada, dica = "") => {
  const id = `ep-${Math.random().toString(36).slice(2, 8)}`;
  entrada.id = id;
  return h("div", { class: "campo" }, h("label", { class: "campo__rotulo", for: id }, rotulo), entrada, h("p", { class: "campo__dica", hidden: !dica }, dica));
};
export const texto = (valor, extra = {}) => {
  const e = h("input", { class: "campo__entrada", type: "text", autocomplete: "off", ...extra });
  e.value = valor;
  return e;
};

// A lista de pagamentos (valor + data, uma linha por pagamento, como a lista de materiais) com o "Pago / Falta" embaixo.
// `campoValor` = o campo do valor total do pedido (o "Falta" acompanha o que for digitado nele). `iniciais` = [{ valor, data, tipo }] (texto
// nos campos; `tipo` = o do pagamento que já existia, null = linha nova). `dataPadrao()` = a data que uma linha nova já traz.
// Devolve { elementos (para pôr no formulário), novaLinha, ler(), marcar(erros) }.
export function montarPagamentos(campoValor, iniciais = [], dataPadrao = hoje) {
  const linhas = []; // { caixa, valor, data, tipo, remover }
  const lista = h("div", { class: "materiais" });
  const vazio = h("p", { class: "suave" }, "Nenhum pagamento ainda.");
  const resumo = h("p", { class: "materiais__total" });
  const titulos = h("div", { class: "material material--pagamento material--titulo", "aria-hidden": "true" }, h("span", {}, "Valor (R$)"), h("span", {}, "Data"));

  function atualizar() {
    vazio.hidden = linhas.length > 0;
    titulos.hidden = linhas.length === 0;
    const pago = linhas.reduce((soma, l) => soma + (lerReais(l.valor.value).centavos ?? 0), 0);
    const total = lerReais(campoValor.value).centavos;
    // (replaceChildren escreveria o texto "null" no lugar de um item nulo: por isso o "Falta" só entra quando há valor total.)
    resumo.replaceChildren(h("span", {}, `Pago: ${formatarReais(pago)}`), ...(total === null ? [] : [h("span", {}, `Falta: ${formatarReais(Math.max(total - pago, 0))}`)]));
    linhas.forEach((l, i) => {
      l.valor.setAttribute("aria-label", `Valor do pagamento ${i + 1}`);
      l.data.setAttribute("aria-label", `Data do pagamento ${i + 1}`);
      l.remover.setAttribute("aria-label", `Remover pagamento ${i + 1}`);
    });
  }

  function novaLinha(pagamento = { valor: "", data: dataPadrao(), tipo: null }) {
    const entradaValor = texto(pagamento.valor, { inputmode: "decimal", maxlength: "12", placeholder: "0,00", oninput: atualizar });
    const entradaData = h("input", { class: "campo__entrada", type: "date" });
    entradaData.value = pagamento.data;
    const linha = { valor: entradaValor, data: entradaData, tipo: pagamento.tipo };
    linha.remover = h("button", { class: "botao botao--discreto", type: "button", onclick: () => remover(linha) }, icone("excluir"), "Remover");
    linha.caixa = h(
      "div",
      { class: "material material--pagamento" },
      h("div", { class: "campo" }, entradaValor, h("p", { class: "campo__dica", hidden: true })),
      h("div", { class: "campo" }, entradaData, h("p", { class: "campo__dica", hidden: true })),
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
    (linhas[posicao]?.valor ?? linhas.at(-1)?.valor ?? adicionar).focus(); // o botão apertado saiu da tela: o teclado vai para a vizinha
  }

  const adicionar = h("button", { class: "botao botao--contorno botao--pequeno", type: "button", onclick: () => novaLinha().valor.focus() }, icone("mais"), "Adicionar pagamento");
  for (const pagamento of iniciais) novaLinha(pagamento);
  campoValor.addEventListener("input", atualizar);
  atualizar();

  return {
    elementos: [h("h3", { class: "campo__rotulo" }, "Pagamentos"), titulos, vazio, lista, h("div", {}, adicionar), resumo],
    novaLinha,
    // O texto de cada linha, como está na tela: [{ valor, data, tipo }].
    ler: () => linhas.map((l) => ({ valor: l.valor.value, data: l.data.value, tipo: l.tipo })),
    // Escreve (ou, com null, apaga) a frase de erro de cada campo: `erros` = [{ valor, data }, ...], uma posição por linha.
    marcar(erros) {
      linhas.forEach((l, i) => {
        for (const [campoDaLinha, chave] of [[l.valor, "valor"], [l.data, "data"]]) {
          const frase = erros?.[i]?.[chave];
          marcarCampo(campoDaLinha, Boolean(frase), frase ?? "");
        }
      });
    },
  };
}

// O pedido inteiro como ele fica, para a função salvar_pedido do banco (a mesma das duas janelas).
const gravar = (pedido, dados) =>
  esperar(
    banco.rpc("salvar_pedido", {
      p_pedido_id: pedido.id,
      p_produto: dados.produto,
      p_quantidade: dados.quantidade,
      p_valor_total: dados.valor_total,
      p_forma_pagamento: dados.forma_pagamento,
      p_prazo_entrega: dados.prazo_entrega,
      p_pagamentos: dados.pagamentos,
      p_materiais: dados.materiais ?? undefined, // sem materiais novos a chave nem vai: o banco deixa os materiais como estão
    }),
  );

// Abre a janela. `tela` é a tela de Produção (cria o "modo salvando" e mostra os avisos); `aoSalvar(dados)` roda depois de o banco
// gravar: quem chama atualiza o pedido que tem na memória e desenha o quadro de novo.
export function editarPedido(pedido, { tela, aoSalvar }) {
  abrirJanela(`Editar pedido de ${pedido.criancas.nome}`, (conteudo, fechar) => {
    const produto = texto(pedido.produto, { maxlength: "200" });
    const quantidade = texto(String(pedido.quantidade), { inputmode: "numeric", maxlength: "3" });
    const valor = texto(formatarValor(centavos(pedido.valor_total)), { inputmode: "decimal", maxlength: "12" });
    const prazo = h("input", { class: "campo__entrada", type: "date" });
    prazo.value = pedido.prazo_entrega;
    // Pix e Dinheiro; um pedido antigo que ainda está com Cartão continua podendo mostrar Cartão.
    const formas = ["pix", "dinheiro", ...(pedido.forma_pagamento === "cartao" ? ["cartao"] : [])];
    const forma = h("select", { class: "campo__entrada" }, formas.map((f) => h("option", { value: f }, NOME_DA_FORMA[f])));
    forma.value = pedido.forma_pagamento;

    const jaTinhaPagamento = pedido.pagamentos.length > 0;
    const ordenados = [...pedido.pagamentos].sort((a, b) => (a.data ?? "").localeCompare(b.data ?? ""));
    const pagamentos = montarPagamentos(valor, ordenados.map((p) => ({ valor: formatarValor(centavos(p.valor)), data: p.data, tipo: p.tipo })));

    const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));
    const form = h(
      "form",
      { class: "pilha", novalidate: true, onsubmit: salvar },
      campo("Produto", produto),
      h("div", { class: "campos-linha" }, campo("Quantidade", quantidade), campo("Valor total (R$)", valor), campo("Forma de pagamento", forma)),
      campo("Data de entrega", prazo),
      ...pagamentos.elementos,
      caixaDeErro,
      h(
        "div",
        { class: "dialogo__acoes" },
        h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Cancelar"),
        h("button", { class: "botao", type: "submit" }, "Salvar pedido"),
      ),
    );
    form.addEventListener("input", (evento) => marcarCampo(evento.target, false));
    conteudo.append(form); // ao abrir, o <dialog> leva o teclado ao primeiro campo

    async function salvar(evento) {
      evento.preventDefault();
      caixaDeErro.hidden = true;
      const { dados, erros } = conferirEdicaoDoPedido(
        {
          produto: produto.value,
          quantidade: quantidade.value,
          valor: valor.value,
          forma: forma.value,
          prazo: prazo.value,
          jaTinhaPagamento,
          pagamentos: pagamentos.ler(),
        },
        hoje(),
      );
      // Limpa os erros de antes e marca os de agora.
      for (const e of [produto, quantidade, valor, forma, prazo]) marcarCampo(e, false);
      pagamentos.marcar(null);
      if (erros) {
        const marcar = (entrada, frase) => frase && marcarCampo(entrada, true, frase);
        marcar(produto, erros.produto);
        marcar(quantidade, erros.quantidade);
        marcar(valor, erros.valor);
        marcar(forma, erros.forma);
        marcar(prazo, erros.prazo);
        pagamentos.marcar(erros.pagamentos);
        form.querySelector(".campo--erro input, .campo--erro select")?.focus(); // leva o cursor ao primeiro campo que precisa de ajuda
        return;
      }
      await tela.salvando(form, caixaDeErro, async () => {
        await gravar(pedido, dados);
        fechar();
        aoSalvar(dados);
      });
    }
  });
}

// Abre a janela "Adicionar produto": soma mais um produto ao pedido que já existe, no mesmo cartão (nome, quantidade e valor total
// aumentam; o que foi pago agora entra na lista de pagamentos). Mesma gravação e mesmo `aoSalvar` da janela "Editar pedido".
export function adicionarProduto(pedido, { tela, aoSalvar }) {
  abrirJanela(`Adicionar produto ao pedido de ${pedido.criancas.nome}`, (conteudo, fechar) => {
    const produto = texto("", { maxlength: "200", placeholder: "Ex.: Laço de cabelo" });
    const quantidade = texto("1", { inputmode: "numeric", maxlength: "3" });
    const valor = texto("", { inputmode: "decimal", maxlength: "12", placeholder: "0,00" });
    const pago = texto("", { inputmode: "decimal", maxlength: "12", placeholder: "0,00" });
    const previa = h("p", { class: "suave" });
    const raizDosMateriais = h("div");
    const materiais = montarEditorDeMateriais(raizDosMateriais); // começa vazio: material é opcional
    const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));

    // "O pedido passa de R$ 529,00 para R$ 559,50": ela vê na hora o que vai mudar.
    function atualizarPrevia() {
      const novo = lerReais(valor.value).centavos;
      const antes = centavos(pedido.valor_total);
      previa.textContent = novo ? `O valor total do pedido passa de ${formatarReais(antes)} para ${formatarReais(antes + novo)}.` : `Valor total do pedido hoje: ${formatarReais(antes)}.`;
    }
    valor.addEventListener("input", atualizarPrevia);
    atualizarPrevia();

    const form = h(
      "form",
      { class: "pilha", novalidate: true, onsubmit: salvar },
      h("p", { class: "suave" }, `Pedido de agora: ${pedido.produto} · ${pedido.quantidade} un.`),
      campo("Produto", produto),
      h("div", { class: "campos-linha" }, campo("Quantidade", quantidade), campo("Valor deste produto (R$)", valor), campo("Já pago deste produto (R$)", pago, "Pago hoje. Pode ficar em branco.")),
      previa,
      h("h3", { class: "campo__rotulo" }, "Materiais deste produto (opcional)"),
      raizDosMateriais,
      caixaDeErro,
      h(
        "div",
        { class: "dialogo__acoes" },
        h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Cancelar"),
        h("button", { class: "botao", type: "submit" }, "Adicionar produto"),
      ),
    );
    form.addEventListener("input", (evento) => marcarCampo(evento.target, false));
    conteudo.append(form);

    async function salvar(evento) {
      evento.preventDefault();
      caixaDeErro.hidden = true;
      const { materiais: listaDeMateriais, erro: erroNosMateriais } = materiais.ler(); // marca as linhas de material com problema
      const campos = { produto: produto.value, quantidade: quantidade.value, valor: valor.value, pago: pago.value, materiais: listaDeMateriais };
      const { dados, erros: erroNosCampos } = conferirProdutoNovo(pedido, campos, hoje());
      for (const e of [produto, quantidade, valor, pago]) marcarCampo(e, false);
      if (erroNosCampos || erroNosMateriais) {
        const erros = erroNosCampos ?? {};
        if (erros.produto) marcarCampo(produto, true, erros.produto);
        if (erros.quantidade) marcarCampo(quantidade, true, erros.quantidade);
        if (erros.valor) marcarCampo(valor, true, erros.valor);
        if (erros.pago) marcarCampo(pago, true, erros.pago);
        form.querySelector(".campo--erro input")?.focus(); // leva o cursor ao primeiro campo que precisa de ajuda
        return;
      }
      await tela.salvando(form, caixaDeErro, async () => {
        await gravar(pedido, dados);
        fechar();
        aoSalvar(dados);
      });
    }
  });
}
