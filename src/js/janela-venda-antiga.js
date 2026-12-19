// A janela "Registrar venda antiga" da tela Vendas: lança uma venda que nunca foi registrada no sistema, com a data em que foi feita e a data de
// cada pagamento. A venda entra como ENTREGUE e conta no mês dela em Vendas (a função criar_venda_antiga do banco cuida disso: veja a migração
// 20261219180000_venda_antiga.sql). A conferência do que foi digitado está em js/pedidos.js (conferirVendaAntiga).
// (A escolha de cliente e criança é parecida com a do "Novo pedido", js/novo-pedido.js, mas lá ela está amarrada ao formulário da tela de Produção.)
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { esperar } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { abrirJanela } from "./janela.js";
import { formatarValor, hoje, lerReais, porNome } from "./formatos.js";
import { montarEditorDeMateriais } from "./materiais.js";
import { NOME_DA_FORMA, PROPRIA_CLIENTE, conferirQuemComprou, conferirVendaAntiga } from "./pedidos.js";
import { campo, montarPagamentos, texto } from "./janela-pedido.js";

// `tela` = a tela Vendas (js/tela.js: o "modo salvando" e os avisos). `aoSalvar({ dia, quem })` roda depois de o banco gravar.
export function registrarVendaAntiga({ tela, aoSalvar }) {
  abrirJanela("Registrar venda antiga", (conteudo, fechar) => {
    const idDaVenda = crypto.randomUUID(); // gerado aqui: se a resposta se perder e ela tentar de novo, o banco recusa a duplicata (23505)
    let vez = 0; // sobe a cada troca de cliente: a lista de crianças de uma cliente antiga é descartada
    const aberta = () => conteudo.isConnected; // a janela foi fechada (inclusive com Esc) enquanto uma resposta vinha?
    let clientesCarregadas = false; // sem a lista, "Sem cadastro" pareceria escolhido de propósito: não deixa salvar até ela chegar

    const escolha = (guia) => h("select", { class: "campo__entrada" }, h("option", { value: "" }, guia));
    const preencher = (lista, itens, guia) => lista.replaceChildren(h("option", { value: "" }, guia), ...itens.map((item) => h("option", { value: item.id }, item.nome)));

    const campoMae = escolha("Carregando…");
    const campoCrianca = escolha("Escolha a cliente primeiro");
    campoCrianca.disabled = true;
    const blocoCrianca = campo("Para quem foi a venda", campoCrianca);
    blocoCrianca.hidden = true; // só aparece quando há cliente escolhida
    const nomeAvulso = texto("", { maxlength: "120", placeholder: "Ex.: Maria" });
    const blocoNome = campo("Nome da cliente (opcional)", nomeAvulso); // o contrário: só aparece quando NÃO há cliente cadastrada
    const produto = texto("", { maxlength: "200", placeholder: "Ex.: Vestido de noiva" });
    const quantidade = texto("1", { inputmode: "numeric", maxlength: "3" });
    const valor = texto("", { inputmode: "decimal", maxlength: "12", placeholder: "0,00" });
    const forma = h("select", { class: "campo__entrada" }, h("option", { value: "" }, "Escolha"), ["pix", "dinheiro"].map((f) => h("option", { value: f }, NOME_DA_FORMA[f])));
    const dataVenda = h("input", { class: "campo__entrada", type: "date", max: hoje() });
    const pagamentos = montarPagamentos(valor, [], () => dataVenda.value);
    const raizDosMateriais = h("div");
    const editor = montarEditorDeMateriais(raizDosMateriais);

    // "Pago por inteiro": uma linha com o valor da venda, na data da venda (o caso mais comum de venda antiga).
    const pagoInteiro = h(
      "button",
      {
        class: "botao botao--discreto botao--pequeno",
        type: "button",
        onclick: () => {
          const total = lerReais(valor.value).centavos;
          if (!total) {
            marcarCampo(valor, true, "Digite o valor da venda primeiro.");
            valor.focus();
            return;
          }
          pagamentos.novaLinha({ valor: formatarValor(total), data: dataVenda.value, tipo: null });
        },
      },
      icone("check"),
      "Pago por inteiro",
    );
    const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));

    async function carregarMaes() {
      try {
        const dados = await esperar(banco.from("maes").select("id, nome"));
        if (!aberta()) return;
        preencher(campoMae, dados.sort(porNome), "Sem cadastro (não está nos Clientes)");
        clientesCarregadas = true;
      } catch (erro) {
        if (!aberta()) return;
        preencher(campoMae, [], "Não foi possível carregar as clientes");
        tela.avisar("erro", erro.message, carregarMaes);
      }
    }

    async function aoEscolherMae() {
      marcarCampo(campoMae, false);
      marcarCampo(campoCrianca, false);
      const estaVez = ++vez;
      blocoCrianca.hidden = !campoMae.value;
      blocoNome.hidden = Boolean(campoMae.value);
      if (!campoMae.value) {
        preencher(campoCrianca, [], "Escolha a cliente primeiro");
        campoCrianca.disabled = true;
        return;
      }
      preencher(campoCrianca, [], "Carregando…");
      campoCrianca.disabled = true;
      try {
        const dados = await esperar(banco.from("criancas").select("id, nome").eq("mae_id", campoMae.value));
        if (estaVez !== vez || !aberta()) return;
        const opcoes = [...dados.sort(porNome), { id: PROPRIA_CLIENTE, nome: "A própria cliente" }];
        preencher(campoCrianca, opcoes, dados.length ? "Escolha a criança ou a própria cliente" : "Nenhuma criança cadastrada");
        campoCrianca.disabled = false;
        if (dados.length === 1) campoCrianca.value = dados[0].id;
      } catch (erro) {
        if (estaVez !== vez || !aberta()) return;
        preencher(campoCrianca, [], "Não foi possível carregar as crianças");
        tela.avisar("erro", erro.message, aoEscolherMae);
      }
    }
    campoMae.addEventListener("change", aoEscolherMae);

    const form = h(
      "form",
      { class: "pilha", novalidate: true, onsubmit: salvar },
      h("p", { class: "suave" }, "Para uma venda que você fez e nunca lançou no sistema. Ela entra como entregue e conta no mês da data da venda."),
      campo("Cliente (a mãe), se estiver cadastrada", campoMae),
      blocoNome,
      blocoCrianca,
      campo("Produto", produto),
      h("div", { class: "campos-linha" }, campo("Quantidade", quantidade), campo("Valor total (R$)", valor), campo("Forma de pagamento", forma)),
      campo("Data da venda", dataVenda),
      ...pagamentos.elementos.slice(0, 1), // o título "Pagamentos"
      h("p", { class: "campo__dica" }, "Lance cada pagamento com a data em que o dinheiro entrou: ele conta no mês dessa data."),
      ...pagamentos.elementos.slice(1),
      h("div", {}, pagoInteiro),
      h("h3", { class: "campo__rotulo" }, "Materiais (opcional)"),
      raizDosMateriais,
      caixaDeErro,
      h(
        "div",
        { class: "dialogo__acoes" },
        h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Cancelar"),
        h("button", { class: "botao", type: "submit" }, "Registrar venda"),
      ),
    );
    form.addEventListener("input", (evento) => marcarCampo(evento.target, false));
    conteudo.append(form);
    carregarMaes();

    async function salvar(evento) {
      evento.preventDefault();
      caixaDeErro.hidden = true;
      const { materiais: listaDeMateriais } = editor.ler(); // marca as linhas de material com problema
      const { dados, erros: erroNosCampos } = conferirVendaAntiga(
        {
          produto: produto.value,
          quantidade: quantidade.value,
          valor: valor.value,
          forma: forma.value,
          dataVenda: dataVenda.value,
          pagamentos: pagamentos.ler(),
        },
        hoje(),
      );
      for (const e of [campoMae, campoCrianca, nomeAvulso, produto, quantidade, valor, forma, dataVenda]) marcarCampo(e, false);
      pagamentos.marcar(null);
      const erros = erroNosCampos ?? {};
      const marcar = (entrada, frase) => frase && marcarCampo(entrada, true, frase);
      if (!clientesCarregadas) marcar(campoMae, "As clientes não carregaram. Tente de novo ou feche e abra esta janela.");
      const comprador = conferirQuemComprou(campoMae.value, campoCrianca.value, nomeAvulso.value); // a cliente é opcional; com ela, falta dizer para quem foi
      marcar(campoCrianca, comprador.erro);
      marcar(nomeAvulso, comprador.erroNome);
      marcar(produto, erros.produto);
      marcar(quantidade, erros.quantidade);
      marcar(valor, erros.valor);
      marcar(forma, erros.forma);
      marcar(dataVenda, erros.dataVenda);
      pagamentos.marcar(erros.pagamentos);
      const primeiro = form.querySelector(".campo--erro input, .campo--erro select");
      if (primeiro) return primeiro.focus(); // leva o cursor ao primeiro campo que precisa de ajuda
      if (!dados) return;

      // O nome para o aviso depois de salvar: a criança, ou a cliente se foi para ela; sem cliente cadastrada, o nome digitado (se houver).
      const quem = comprador.maeId ? (comprador.criancaId ? campoCrianca : campoMae).selectedOptions[0].textContent : comprador.clienteAvulsa;
      await tela.salvando(form, caixaDeErro, async () => {
        try {
          await esperar(
            banco.rpc("criar_venda_antiga", {
              p_id: idDaVenda,
              p_mae_id: comprador.maeId, // null = venda sem cliente cadastrada
              p_crianca_id: comprador.criancaId, // null = venda da própria cliente (ou sem cliente)
              p_cliente_avulsa: comprador.clienteAvulsa, // o nome de quem não está cadastrada (só vai sem cliente)
              p_produto: dados.produto,
              p_quantidade: dados.quantidade,
              p_valor_total: dados.valor_total,
              p_forma_pagamento: dados.forma_pagamento,
              p_data_venda: dados.data_venda,
              p_pagamentos: dados.pagamentos,
              p_materiais: listaDeMateriais,
            }),
          );
        } catch (erro) {
          if (erro.codigo !== "23505") throw erro; // 23505 = já estava salva (a resposta anterior se perdeu)
        }
        fechar();
        aoSalvar({ dia: dados.data_venda, quem });
      });
    }
  });
}
