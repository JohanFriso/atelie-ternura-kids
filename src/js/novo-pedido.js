// Formulário "Novo pedido" (Etapa 7): é uma das vistas da tela de Produção (data-vista="novo").
// Ela escolhe a cliente e para quem é o pedido (uma criança dela, ou a própria cliente, quando é uma adulta), preenche
// produto, valores, forma de pagamento, prazo e materiais, e o pedido nasce na coluna Aprovados, junto com o pagamento
// da entrada (se houve) e a lista de materiais.
import { banco } from "./banco.js";
import { vigiarDigitacao } from "./dialogo.js";
import { h } from "./dom.js";
import { esperar } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { emReais, formatarReais, formatarValor, lerReais, porNome } from "./formatos.js";
import { montarEditorDeMateriais } from "./materiais.js";

const $ = (seletor) => document.querySelector(seletor);

// O valor da opção "A própria cliente" da lista de crianças (não é o número de criança nenhuma): no banco, o pedido dela fica SEM criança.
const PROPRIA_CLIENTE = "propria-cliente";

// `tela` são as peças comuns da tela de Produção (js/tela.js). `voltar(nomeDaCrianca, idDoPedido)` leva de volta ao quadro;
// sem nome é porque ela cancelou. Devolve { abrir, resetar }.
export function iniciarNovoPedido(tela, voltar) {
  const form = $("#form-pedido");
  const campoMae = $("#pedido-mae");
  const campoCrianca = $("#pedido-crianca");
  const campoProduto = $("#pedido-produto");
  const campoQuantidade = $("#pedido-quantidade");
  const campoValor = $("#pedido-valor");
  const campoPago = $("#pedido-pago");
  const botaoMetade = $("#botao-metade"); // atalho "50% do total", logo abaixo do valor já pago
  const textoFalta = $("#pedido-falta");
  const grupoForma = $("#grupo-forma"); // as 2 opções: Pix / Dinheiro
  const campoPrazo = $("#pedido-prazo");
  const caixaDeErro = $("#form-pedido-erro");
  const materiais = montarEditorDeMateriais($("#pedido-materiais"));
  const digitacao = vigiarDigitacao(form);

  let idDoPedido = null; // o número do pedido, gerado aqui quando o formulário abre (explicado em salvar)
  let vez = 0; // sobe a cada troca de cliente: a lista de crianças de uma cliente antiga é descartada
  let semCriancas = false; // a cliente escolhida ainda não tem criança cadastrada


  // ---------- As duas listas de escolha ----------

  // Troca as opções de uma lista de escolha. `itens` = [{ id, nome }]; a primeira opção (sem valor) é o texto-guia.
  function preencher(lista, itens, guia) {
    lista.replaceChildren(h("option", { value: "" }, guia), ...itens.map((item) => h("option", { value: item.id }, item.nome)));
  }

  // A lista de crianças espera: ainda sem cliente escolhida ou buscando no banco.
  function esperarCrianca(guia) {
    semCriancas = false;
    preencher(campoCrianca, [], guia);
    campoCrianca.disabled = true;
  }

  async function carregarMaes() {
    const minha = tela.versao;
    try {
      const dados = await esperar(banco.from("maes").select("id, nome"));
      if (minha !== tela.versao) return; // ela já saiu do formulário
      tela.limparAvisoDeErro();
      preencher(campoMae, dados.sort(porNome), dados.length ? "Escolha a cliente" : "Nenhuma cliente cadastrada");
    } catch (erro) {
      if (minha !== tela.versao) return;
      preencher(campoMae, [], "Não foi possível carregar as clientes");
      tela.avisar("erro", erro.message, () => carregarMaes());
    }
  }

  // Ela escolheu (ou trocou) a cliente: busca as crianças dela.
  async function aoEscolherMae() {
    marcarCampo(campoMae, false);
    marcarCampo(campoCrianca, false);
    const minha = tela.versao;
    const estaVez = ++vez;
    const maeId = campoMae.value;
    if (!maeId) return esperarCrianca("Escolha a cliente primeiro");

    esperarCrianca("Carregando…");
    try {
      const dados = await esperar(banco.from("criancas").select("id, nome").eq("mae_id", maeId));
      if (estaVez !== vez || minha !== tela.versao) return;
      tela.limparAvisoDeErro();
      semCriancas = dados.length === 0;
      // As crianças dela e, no fim da lista, "A própria cliente". Com mais de uma opção nada vem escolhido, e com cliente sem criança
      // também não (nem a própria cliente): quem esqueceu de cadastrar a criança precisa perceber, em vez de lançar o pedido para a mãe sem querer.
      const opcoes = [...dados.sort(porNome), { id: PROPRIA_CLIENTE, nome: "A própria cliente" }];
      preencher(campoCrianca, opcoes, semCriancas ? "Nenhuma criança cadastrada" : "Escolha a criança ou a própria cliente");
      campoCrianca.disabled = false;
      if (dados.length === 1) campoCrianca.value = dados[0].id; // só uma criança: já vem escolhida
    } catch (erro) {
      if (estaVez !== vez || minha !== tela.versao) return;
      esperarCrianca("Não foi possível carregar as crianças");
      tela.avisar("erro", erro.message, aoEscolherMae); // tentar de novo = buscar as crianças outra vez
    }
  }


  // ---------- Conferir e salvar ----------

  function limparErros() {
    for (const campo of [campoMae, campoCrianca, campoProduto, campoQuantidade, campoValor, campoPago, grupoForma, campoPrazo]) marcarCampo(campo, false);
    caixaDeErro.hidden = true;
  }

  // "Falta pagar: R$ 190,00", enquanto ela digita o valor total e o valor já pago.
  function mostrarFalta() {
    const total = lerReais(campoValor.value);
    const pago = lerReais(campoPago.value);
    const falta = (total.centavos ?? 0) - (pago.centavos ?? 0);
    const confere = total.centavos > 0 && !total.erro && !pago.erro && falta >= 0;
    textoFalta.textContent = confere ? `Falta pagar: ${formatarReais(falta)}` : "";
  }

  // Botão "50% do total": escreve no valor já pago a metade do valor total (se sobrar meio centavo, arredonda
  // para baixo). É só um atalho: o que foi escrito pode ser corrigido na mão, e se o total mudar depois a
  // entrada não é refeita sozinha (a frase "Falta pagar" se atualiza e o valor pago nunca passa do total).
  function usarMetade() {
    const total = lerReais(campoValor.value);
    if (total.erro || !total.centavos) { // vazio, mal escrito ou zero: sem valor total não há metade
      marcarCampo(campoValor, true, total.erro || (total.centavos === 0 ? "O valor total precisa ser maior que zero." : "Digite o valor total primeiro."));
      campoValor.focus();
      return;
    }
    campoPago.value = formatarValor(Math.floor(total.centavos / 2));
    marcarCampo(campoPago, false); // se havia um erro neste campo, ele já não vale
    mostrarFalta();
    campoPago.focus(); // o leitor de tela lê o campo com o valor novo
  }

  async function salvar(evento) {
    evento.preventDefault(); // sem isto o navegador recarregaria a página
    limparErros();

    // 1) Conferir o que foi digitado, ANTES de usar a internet. Cada problema aparece escrito embaixo do campo.
    const maeId = campoMae.value;
    const criancaId = campoCrianca.value;
    if (!maeId) marcarCampo(campoMae, true, "Escolha a cliente.");
    else if (!criancaId) marcarCampo(campoCrianca, true, semCriancas ? "Esta cliente ainda não tem criança cadastrada. Escolha “A própria cliente” ou cadastre a criança na aba Clientes." : "Escolha a criança ou a própria cliente.");

    const produto = campoProduto.value.trim();
    if (!produto) marcarCampo(campoProduto, true, "Digite o produto. Exemplo: Vestido de festa.");

    const quantidade = campoQuantidade.value.trim();
    if (!/^\d{1,3}$/.test(quantidade) || Number(quantidade) < 1) marcarCampo(campoQuantidade, true, "Digite de 1 a 999.");

    const total = lerReais(campoValor.value);
    if (total.erro) marcarCampo(campoValor, true, total.erro);
    else if (total.centavos === null) marcarCampo(campoValor, true, "Digite o valor total.");
    else if (total.centavos === 0) marcarCampo(campoValor, true, "O valor total precisa ser maior que zero.");

    const pago = lerReais(campoPago.value); // em branco = nada pago ainda
    const entrada = pago.centavos ?? 0;
    if (pago.erro) marcarCampo(campoPago, true, pago.erro);
    else if (entrada > (total.centavos ?? Infinity)) marcarCampo(campoPago, true, "O valor pago não pode ser maior que o valor total.");

    const forma = form.elements.forma.value; // "pix", "dinheiro" ou "" (não escolheu)
    if (!forma) marcarCampo(grupoForma, true, "Escolha a forma de pagamento.");

    const prazo = campoPrazo.value; // "aaaa-mm-dd" ou "" (vazio ou incompleto)
    if (!prazo) marcarCampo(campoPrazo, true, "Escolha a data de entrega.");
    else if (prazo.split("-")[0].length > 4) marcarCampo(campoPrazo, true, "Confira o ano da data de entrega.");

    const { materiais: lista } = materiais.ler(); // marca as linhas de material com problema

    const primeiroComErro = form.querySelector(".campo--erro input, .campo--erro select");
    if (primeiroComErro) {
      primeiroComErro.focus(); // leva o cursor ao primeiro campo que precisa de ajuda
      return;
    }

    // 2) Salvar no banco: o pedido, a entrada e os materiais vão juntos (função criar_pedido): ou grava tudo, ou nada.
    //    O número do pedido nasce aqui no programa. Se a internet cair DEPOIS de o banco gravar e a resposta se
    //    perder, o "tentar de novo" manda o MESMO número: o banco recusa a duplicata (erro 23505) e nós tratamos
    //    como "já estava salvo", em vez de criar o pedido duas vezes.
    // O nome da frase "Pedido de … criado": o da criança ou, no pedido da própria cliente, o dela.
    const nomeDaCrianca = (criancaId === PROPRIA_CLIENTE ? campoMae : campoCrianca).selectedOptions[0].textContent;
    await tela.salvando(form, caixaDeErro, async () => {
      try {
        await esperar(
          banco.rpc("criar_pedido", {
            p_id: idDoPedido,
            p_mae_id: maeId,
            p_crianca_id: criancaId === PROPRIA_CLIENTE ? null : criancaId, // null = pedido da própria cliente (a chave tem de ir: o PostgREST acha a função pelos nomes)
            p_produto: produto,
            p_quantidade: Number(quantidade),
            p_valor_total: emReais(total.centavos),
            p_forma_pagamento: forma,
            p_prazo_entrega: prazo,
            p_entrada: emReais(entrada),
            p_materiais: lista,
          }),
        );
      } catch (erro) {
        if (erro.codigo !== "23505") throw erro;
      }
      voltar(nomeDaCrianca, idDoPedido); // o número do pedido vai junto: o quadro usa para o cartão novo chegar com animação
    });
  }


  // ---------- Abrir e limpar ----------

  // Abre o formulário vazio.
  function abrir() {
    tela.ir("novo");
    idDoPedido = crypto.randomUUID();
    digitacao.zerar();
    form.reset(); // limpa os campos (a quantidade volta para 1)
    limparErros();
    materiais.limpar();
    textoFalta.textContent = "";
    vez++;
    preencher(campoMae, [], "Carregando…");
    esperarCrianca("Escolha a cliente primeiro");
    campoMae.focus();
    carregarMaes();
  }

  // Ao sair do programa: não deixa dados de clientes nas listas.
  function resetar() {
    vez++;
    idDoPedido = null;
    form.reset();
    limparErros();
    materiais.limpar();
    textoFalta.textContent = "";
    preencher(campoMae, [], "Carregando…");
    esperarCrianca("Escolha a cliente primeiro");
  }

  // Quando ela mexe num campo, a frase de erro dele some (cada campo fica num bloco .campo com a frase embaixo).
  // Nas opções Pix/Dinheiro o erro está no grupo (fieldset), não na bolinha que ela clicou.
  form.addEventListener("input", (evento) => marcarCampo(evento.target.closest("fieldset.campo") ?? evento.target, false));
  campoMae.addEventListener("change", aoEscolherMae);
  campoValor.addEventListener("input", mostrarFalta);
  campoPago.addEventListener("input", mostrarFalta);
  botaoMetade.addEventListener("click", usarMetade);
  form.addEventListener("submit", salvar);
  // "Cancelar" (embaixo) e "Voltar" (no alto) fazem a mesma coisa.
  for (const botao of [$("#botao-cancelar-pedido"), $("#botao-voltar-pedido")]) botao.addEventListener("click", async () => (await digitacao.podeSair()) && voltar());

  return { abrir, resetar };
}
