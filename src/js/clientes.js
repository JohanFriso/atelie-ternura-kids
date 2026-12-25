// Tela de Clientes (Etapa 6): lista de clientes (as mães) com busca, a ficha de cada uma
// e o cadastro das crianças, com a ficha de medidas (a própria cliente, se for atendida, tem a dela).
//
// A tela tem 4 "vistas" (blocos <div data-vista="..."> do index.html). Só uma aparece por vez:
//   lista ─→ mae (ficha da cliente, com as crianças dela) ─→ form-mae  (cadastrar/editar a cliente)
//                                                         └→ form-crianca (cadastrar/editar a criança)
import { banco } from "./banco.js";
import { avatar, h, icone } from "./dom.js";
import { esperar, esperarAlteracao } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { confirmar, vigiarDigitacao } from "./dialogo.js";
import {
  hoje, formatarData, formatarDataCurta, formatarDataDoInstante, lerTelefone, formatarTelefone, linkDoWhatsApp,
  centavos, formatarReais, contar, porNome,
} from "./formatos.js";
import { abrirJanela } from "./janela.js";
import { carregarRoupas, montarFichaDeMedidas, montarLeitura } from "./medidas.js";
import { NOME_DA_ETAPA, totalPago } from "./pedidos.js";
import { textoComparavel } from "./roupas.js";
import { esquecerPedidos } from "./producao.js";
import { criarTela } from "./tela.js";

// ---------- Peças da página (procuradas uma vez só) ----------
const $ = (seletor) => document.querySelector(seletor);

// Trocar de vista, aviso no topo e "modo salvando": js/tela.js (as mesmas peças da tela de Produção).
const tela = criarTela("clientes", "lista");

// vista "lista"
const campoBusca = $("#busca-maes");
const textoContagem = $("#lista-contagem");
const listaMaes = $("#lista-maes");

// vista "mae"
const blocoAvatarMae = $("#mae-avatar");
const tituloMae = $("#mae-nome");
const textoTelefoneMae = $("#mae-telefone");
const botaoWhatsapp = $("#botao-whatsapp");
const blocoMedidasMae = $("#mae-medidas"); // as medidas da própria cliente: só aparece quando ela tem alguma
const textoCriancas = $("#mae-criancas-texto");
const listaCriancas = $("#lista-criancas");
const textoPedidos = $("#mae-pedidos-texto");
const erroPedidos = $("#mae-pedidos-erro");
const listaPedidos = $("#lista-pedidos");

// vista "form-mae"
const formMae = $("#form-mae");
const digitacaoMae = vigiarDigitacao(formMae);
const tituloFormMae = $("#form-mae-titulo");
const textoVoltarMae = $("#voltar-mae-texto"); // o texto do botão "Voltar" do alto: "Voltar para clientes" ou "Voltar para a ficha"
const campoMaeNome = $("#campo-mae-nome");
const campoMaeTelefone = $("#campo-mae-telefone");
const caixaErroMae = $("#form-mae-erro");
const textoDataMedidasMae = $("#texto-data-medidas-mae");

// vista "form-crianca"
const formCrianca = $("#form-crianca");
const digitacaoCrianca = vigiarDigitacao(formCrianca);
const tituloFormCrianca = $("#form-crianca-titulo");
const textoMaeDaCrianca = $("#form-crianca-mae");
const campoCriancaNome = $("#campo-crianca-nome");
const grupoFicha = $("#grupo-ficha"); // as duas opções: Menina / Menino
const campoAnotacoes = $("#campo-anotacoes");
const textoDataMedidas = $("#texto-data-medidas");
const caixaErroCrianca = $("#form-crianca-erro");

// A ficha de medidas (caixinhas e campos), montada dentro do formulário da criança (js/medidas.js).
const fichaMedidas = montarFichaDeMedidas($("#ficha-medidas"));

// A ficha de medidas da própria cliente (adulta), no cadastro dela: a mesma ficha, com as cinco peças (não há Menina/Menino).
// Fica sempre à mostra e nasce sem nenhuma peça marcada, então quem não é atendida como adulta nem repara nela.
const fichaMae = montarFichaDeMedidas($("#ficha-medidas-mae"), { prefixo: "medida-mae", titulo: "Ficha de medidas da cliente (opcional)" });
fichaMae.mostrarPara("adulto");

// Colunas que pedimos ao banco.
const COLUNAS_MAE = "id, nome, telefone, medidas, medidas_em";
const COLUNAS_CRIANCA = "id, nome, ficha, medidas, medidas_em, anotacoes";

// A palavra que ela digita para confirmar que quer excluir a cliente (e tudo o que é dela).
const PALAVRA_DE_CONFIRMAR = "confirmar";

// ---------- O que a tela sabe no momento ----------
let maes = null; // as clientes; null = ainda não carregou
let maeAberta = null; // a cliente da ficha à mostra: { id, nome, telefone, medidas, medidas_em }
let criancas = null; // as crianças dela; null = ainda não carregou
let pedidosDaMae = null; // os pedidos dela, do mais novo para o mais antigo; null = ainda não carregou
let maeEditando = null; // cliente no formulário (null = cadastrando uma nova)
let criancaEditando = null; // criança no formulário (null = cadastrando uma nova)
let medidasIniciais = "{}"; // as medidas da criança como estavam ao abrir o formulário (para saber se mudaram)
let medidasIniciaisMae = "{}"; // o mesmo, para as medidas da cliente


// =============================================================================
// AJUDANTES
// =============================================================================

// Tira acentos e maiúsculas, para a busca achar "jose" em "José".
const simples = (texto) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Frase para quando o banco recusa apagar porque já existe pedido ligado (código 23503), ou a frase pronta do erro.
function frasePara(erro, quem) {
  return erro.codigo === "23503" ? `Não dá para excluir ${quem}: já existem pedidos ligados a esse cadastro.` : erro.message;
}

// Há alguma medida anotada? (`{}` é "nada marcado".) Serve à criança e à cliente.
const temMedidas = (medidas) => Object.keys(medidas ?? {}).length > 0;

// Medidas digitadas numa peça que ficou de fora (caixinha desmarcada ou peça que a ficha não tem) seriam apagadas ao
// salvar: ela precisa saber disso antes. Devolve false se ela desistiu. `ficha` é a ficha de medidas do formulário.
async function podeApagarOsEscondidos(ficha) {
  const perdidas = ficha.blocosEscondidosComDados();
  if (!perdidas.length) return true;
  return confirmar({
    titulo: "Apagar medidas que ficaram de fora?",
    texto: `Estas peças têm medidas digitadas, mas a caixinha delas não está marcada: ${new Intl.ListFormat("pt-BR").format(perdidas)}. Se continuar, essas medidas serão apagadas.`,
    rotulo: "Sim, apagar e salvar",
  });
}

// A data das medidas: hoje, se elas são novas ou mudaram; a data antiga, se continuam iguais; nenhuma, se não há medidas.
// (Não usamos o "salvo em": salvar só o nome não renova a data.) `iniciais` = as medidas como estavam ao abrir o formulário.
function dataDasMedidas(medidas, iniciais, dataAntiga) {
  if (!temMedidas(medidas)) return null;
  return textoComparavel(medidas) !== iniciais || !dataAntiga ? hoje() : dataAntiga; // (sem depender da ordem das chaves)
}


// =============================================================================
// VISTA 1: LISTA DE CLIENTES
// =============================================================================

// Pede ao banco todas as clientes, cada uma com a lista das crianças (só o id: queremos a quantidade).
// ponytail: o Supabase devolve no máximo 1000 linhas por consulta; se o ateliê passar disso, buscar por páginas.
async function carregarLista() {
  const minha = tela.versao;
  try {
    const dados = await esperar(banco.from("maes").select(`${COLUNAS_MAE}, criancas(id)`));
    if (minha !== tela.versao) return; // ela já foi para outra vista: esta resposta não vale mais
    const primeiraVez = maes === null; // a lista ainda não tinha aparecido nenhuma vez
    maes = dados.sort(porNome);
    tela.limparAvisoDeErro();
    desenharLista();
    if (primeiraVez) chegarLista();
  } catch (erro) {
    if (minha !== tela.versao) return;
    if (maes === null) textoContagem.textContent = ""; // tira o "Carregando…" (se já havia lista na tela, ela fica como estava)
    tela.avisar("erro", erro.message, carregarLista);
  }
}

// A cliente combina com o que foi digitado na busca?
function correspondeABusca(mae) {
  const termo = simples(campoBusca.value.trim());
  if (!termo) return true;
  // Só números (e símbolos de telefone): procura no telefone. Senão: procura no nome.
  if (/^[\d\s()+-]+$/.test(termo)) {
    const numeros = termo.replace(/\D/g, "");
    return numeros !== "" && mae.telefone.includes(numeros);
  }
  return simples(mae.nome).includes(termo);
}

// Escreve a lista na tela (e roda a cada letra digitada na busca).
function desenharLista() {
  if (maes === null) {
    textoContagem.textContent = "Carregando…";
    listaMaes.replaceChildren();
    return;
  }
  const achadas = maes.filter(correspondeABusca);
  if (!maes.length) textoContagem.textContent = "Ainda não há clientes. Clique em “Nova cliente” para cadastrar a primeira.";
  else if (!achadas.length) textoContagem.textContent = "Nenhuma cliente encontrada com essa busca.";
  else if (achadas.length < maes.length) textoContagem.textContent = `${achadas.length} de ${contar(maes.length, "cliente", "clientes")}`;
  else textoContagem.textContent = contar(maes.length, "cliente", "clientes");

  listaMaes.replaceChildren(
    ...achadas.map((mae) =>
      h(
        "li",
        {},
        h(
          "button",
          { class: "lista__item", type: "button", onclick: () => abrirMae(mae) },
          avatar(mae.nome),
          h(
            "span",
            { class: "lista__texto" },
            h("b", { class: "lista__nome" }, mae.nome),
            h("span", { class: "suave pequeno" }, mae.telefone ? formatarTelefone(mae.telefone) : "Sem telefone"),
          ),
          h("span", { class: "selo" }, mae.criancas.length ? contar(mae.criancas.length, "criança", "crianças") : "Sem crianças"),
          icone("avancar"),
        ),
      ),
    ),
  );
}

// Redesign: na PRIMEIRA vez que a lista aparece, as clientes chegam uma depois da outra (subindo 6 px, 25 ms entre elas, no máximo
// 12, as de baixo já chegam juntas). Não roda a cada letra digitada na busca: aí a lista precisa só mudar, na hora.
function chegarLista() {
  [...listaMaes.children].slice(0, 12).forEach((item, ordem) => {
    item.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
      duration: 240,
      delay: ordem * 25,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)", // o --solta do styles.css
      fill: "backwards",
    });
  });
}

// Mostra a lista com o que já temos e confere no banco. (Roda também quando ela clica na aba Clientes.)
export function mostrarClientes() {
  // Voltou à ficha que estava aberta: o histórico pode ter mudado (pedido novo, pedido que andou de etapa).
  if (tela.vista === "mae") carregarPedidosDaMae();
  if (tela.vista !== "lista") return; // no meio de uma ficha ou de um cadastro: deixa como está
  desenharLista();
  carregarLista();
}

function irParaLista() {
  tela.ir("lista");
  mostrarClientes();
}


// =============================================================================
// VISTA 2: FICHA DA CLIENTE (com as crianças)
// =============================================================================

// Abre a ficha de uma cliente (vinda da lista).
function abrirMae(mae) {
  maeAberta = mae;
  mostrarMae(true);
}

// Mostra a ficha da cliente que está em `maeAberta`. `recarregar` = buscar as crianças de novo no banco
// (depois de cadastrar, editar ou excluir uma criança).
function mostrarMae(recarregar) {
  tela.ir("mae");
  if (recarregar) criancas = pedidosDaMae = null;
  desenharMae();
  desenharCriancas();
  desenharPedidos();
  if (criancas === null) carregarCriancas();
  if (pedidosDaMae === null) carregarPedidosDaMae();
}

function desenharMae() {
  tituloMae.textContent = maeAberta.nome;
  blocoAvatarMae.replaceChildren(avatar(maeAberta.nome, true));
  textoTelefoneMae.textContent = maeAberta.telefone ? formatarTelefone(maeAberta.telefone) : "Sem telefone cadastrado.";
  botaoWhatsapp.hidden = !linkDoWhatsApp(maeAberta.telefone); // sem telefone completo, não há com quem conversar

  // As medidas dela mesma: só aparecem se houver alguma (quem não tem nenhuma não ganha nada a mais na tela).
  const temFicha = temMedidas(maeAberta.medidas);
  blocoMedidasMae.hidden = !temFicha;
  blocoMedidasMae.replaceChildren(
    ...(temFicha ? [h("details", { class: "crianca__medidas" }, h("summary", {}, "Ver medidas"), montarLeitura(maeAberta))] : []),
  );
}

async function carregarCriancas() {
  const minha = tela.versao;
  try {
    // Junto com as crianças, espera a lista de roupas (se ainda não chegou do login): o "Ver medidas" usa os nomes dela.
    const [dados] = await Promise.all([esperar(banco.from("criancas").select(COLUNAS_CRIANCA).eq("mae_id", maeAberta.id)), carregarRoupas()]);
    if (minha !== tela.versao) return;
    criancas = dados.sort(porNome);
    tela.limparAvisoDeErro();
    desenharMae(); // o "Ver medidas" da própria cliente, agora com a lista de roupas
    desenharCriancas();
  } catch (erro) {
    if (minha !== tela.versao) return;
    if (criancas === null) textoCriancas.textContent = ""; // tira o "Carregando…"
    tela.avisar("erro", erro.message, carregarCriancas);
  }
}

function desenharCriancas() {
  if (criancas === null) {
    textoCriancas.textContent = "Carregando…";
    listaCriancas.replaceChildren();
    return;
  }
  textoCriancas.textContent = criancas.length ? "" : "Nenhuma criança cadastrada ainda. Clique em “Adicionar criança”.";
  listaCriancas.replaceChildren(...criancas.map(cartaoDaCrianca));
}

// O cartão de uma criança na ficha da cliente: nome, Menina/Menino, Editar, Excluir e "Ver medidas".
function cartaoDaCrianca(crianca) {
  const temFicha = temMedidas(crianca.medidas) || crianca.anotacoes;
  // aria-label diz de quem é o botão (senão o leitor de tela leria só "Editar, Editar, Editar...").
  return h(
    "article",
    { class: "cartao pilha crianca" },
    h(
      "div",
      { class: "crianca__topo" },
      avatar(crianca.nome),
      h("div", { class: "crianca__nome" }, h("h3", {}, crianca.nome), h("span", { class: "selo" }, crianca.ficha === "menina" ? "Menina" : "Menino")),
      h(
        "div",
        { class: "acoes" },
        h("button", { class: "botao botao--discreto botao--pequeno", type: "button", "aria-label": `Editar ${crianca.nome}`, onclick: () => abrirFormCrianca(crianca) }, icone("editar"), "Editar"),
        h("button", { class: "botao botao--discreto botao--pequeno", type: "button", "aria-label": `Excluir ${crianca.nome}`, onclick: () => excluirCrianca(crianca) }, icone("excluir"), "Excluir"),
      ),
    ),
    // <details> abre e fecha sozinho, sem JavaScript.
    temFicha
      ? h("details", { class: "crianca__medidas" }, h("summary", {}, "Ver medidas"), montarLeitura(crianca))
      : h("p", { class: "suave" }, "Sem medidas anotadas."),
  );
}

// ---------- Histórico de pedidos da cliente ----------

// Pergunta ao banco TODOS os pedidos da cliente aberta (de todas as crianças dela, até os cancelados e os arquivados),
// do mais novo para o mais antigo, com o que já foi pago de cada um. Serve ao histórico da ficha e à janela de excluir,
// que mostra exatamente o que vai embora junto com ela.
const buscarPedidosDaMae = () =>
  esperar(
    banco
      .from("pedidos")
      .select("id, produto, valor_total, etapa, status, criado_em, prazo_entrega, entregue_em, criancas(nome), pagamentos(valor)")
      .eq("mae_id", maeAberta.id)
      .order("criado_em", { ascending: false }),
  );

// Os pedidos dela (de todas as crianças). Se a busca falhar, o erro aparece dentro da própria seção:
// o aviso do topo é das crianças, que carregam ao mesmo tempo, e um apagaria o outro.
async function carregarPedidosDaMae() {
  const minha = tela.versao;
  try {
    const dados = await buscarPedidosDaMae();
    if (minha !== tela.versao) return;
    pedidosDaMae = dados;
    erroPedidos.hidden = true;
    desenharPedidos();
  } catch (erro) {
    if (minha !== tela.versao) return;
    if (pedidosDaMae === null) textoPedidos.textContent = ""; // tira o "Carregando…"
    erroPedidos.replaceChildren(
      icone("alerta"),
      h("span", {}, erro.message),
      h("button", { class: "botao botao--contorno botao--pequeno", type: "button", onclick: () => carregarPedidosDaMae() }, "Tentar de novo"),
    );
    erroPedidos.hidden = false;
  }
}

function desenharPedidos() {
  if (pedidosDaMae === null) {
    textoPedidos.textContent = "Carregando…";
    listaPedidos.replaceChildren();
    return;
  }
  textoPedidos.textContent = pedidosDaMae.length ? contar(pedidosDaMae.length, "pedido", "pedidos") : "Nenhum pedido ainda.";
  listaPedidos.replaceChildren(...pedidosDaMae.map(itemDoPedido));
}

// Uma linha do histórico: criança e produto, datas, valor e a situação do pedido (a etapa, ou "Cancelado").
function itemDoPedido(pedido) {
  const cancelado = pedido.status === "cancelado";
  const detalhes = [`Pedido de ${formatarDataDoInstante(pedido.criado_em)}`];
  if (!cancelado) detalhes.push(pedido.entregue_em ? `Entregue em ${formatarDataCurta(pedido.entregue_em)}` : `Entrega ${formatarDataCurta(pedido.prazo_entrega)}`);
  detalhes.push(formatarReais(centavos(pedido.valor_total)));

  let selo = h("span", { class: "selo" }, NOME_DA_ETAPA[pedido.etapa]);
  if (pedido.etapa === "entregue") selo = h("span", { class: "selo selo--ok" }, NOME_DA_ETAPA.entregue);
  if (cancelado) selo = h("span", { class: "selo selo--erro" }, "Cancelado");

  return h(
    "li",
    { class: "historico__item" },
    h("div", { class: "historico__texto" }, h("b", {}, `${pedido.criancas?.nome ?? "Própria cliente"} · ${pedido.produto}`), h("span", { class: "suave pequeno" }, detalhes.join(" · "))),
    selo,
  );
}

// Excluir a cliente. O banco recusa excluir quem já tem pedido (protege o histórico de vendas), então o caminho é a função
// excluir_mae_com_pedidos: apaga a cliente, as crianças, os pedidos (até os cancelados) e os pagamentos e materiais deles,
// tudo ou nada. Para ninguém apagar isso sem querer, a janela LISTA o que vai embora (buscado na hora no banco, porque a
// lista da ficha pode ter ficado velha) e só exclui depois que ela digita a palavra "confirmar". Vale para toda cliente,
// com ou sem pedidos: é o único jeito de excluir uma cliente.
let conferindoPedidos = false; // true enquanto o banco responde: um segundo clique em Excluir não abre uma segunda janela
async function excluirMae() {
  if (conferindoPedidos) return; // (e o botão não fica "desativado" para o teclado não perder o lugar: a janela devolve o foco a ele)
  const minha = tela.versao;
  conferindoPedidos = true;
  let pedidos;
  try {
    pedidos = await buscarPedidosDaMae();
  } catch (erro) {
    if (minha === tela.versao) tela.avisar("erro", `${erro.message} Nada foi excluído.`);
    return;
  } finally {
    conferindoPedidos = false;
  }
  if (minha !== tela.versao) return; // ela já foi para outra vista: esta conferência não vale mais
  tela.limparAvisoDeErro(); // um "Nada foi excluído" de uma tentativa anterior some quando esta dá certo
  abrirJanelaDeExcluir(maeAberta, pedidos);
}

// A janela de excluir a cliente: o que vai embora, a lista dos pedidos (todos, os cancelados também) e o campo "confirmar".
function abrirJanelaDeExcluir({ id, nome }, pedidos) {
  const temPedidos = pedidos.length > 0;
  const cancelados = pedidos.filter((pedido) => pedido.status === "cancelado").length;
  // Só o dinheiro dos pedidos ATIVOS deixa de contar no faturamento (o dos cancelados já não contava).
  const recebido = pedidos.filter((pedido) => pedido.status === "ativo").reduce((soma, pedido) => soma + totalPago(pedido), 0);
  const oQueVai = criancas?.length === 0 ? "Os dados dela serão apagados" : "Os dados dela e as fichas das crianças serão apagados";

  abrirJanela(`Excluir ${nome}?`, (conteudo, fechar) => {
    const campo = h("input", {
      class: "campo__entrada",
      id: "excluir-confirmar",
      type: "text",
      autocomplete: "off",
      spellcheck: "false",
      autofocus: true, // o teclado já começa aqui, e não na lista de pedidos (que rola e por isso aceita o foco)
      "aria-describedby": "excluir-dica",
    });
    const palavraCerta = () => campo.value.trim().toLowerCase() === PALAVRA_DE_CONFIRMAR;
    // O botão nasce CINZA (aria-disabled, que o styles.css pinta) e só "libera", ficando vermelho, quando a palavra está certa.
    // Fica clicável de propósito: se ela clicar (ou apertar Enter) antes da hora, a frase embaixo do campo explica o que falta.
    const botaoExcluir = h(
      "button",
      { class: "botao botao--perigo", type: "submit", "aria-disabled": "true" },
      temPedidos ? "Sim, excluir tudo" : "Sim, excluir",
    );
    campo.addEventListener("input", () => {
      botaoExcluir.setAttribute("aria-disabled", String(!palavraCerta()));
      if (palavraCerta()) marcarCampo(campo, false); // a frase "Digite a palavra…" some assim que ela acerta
    });
    const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));
    const form = h(
      "form",
      { class: "pilha", novalidate: true, onsubmit: excluir },
      h(
        "p",
        {},
        temPedidos
          ? `Isso exclui ${nome}, as crianças dela e os pedidos abaixo, com os pagamentos e os materiais. Não dá para desfazer. ` +
              `Os pedidos também somem de Vendas, até dos meses passados${recebido > 0 ? ` (os ${formatarReais(recebido)} já recebidos deixam de contar no faturamento)` : ""}.`
          : `${nome} não tem pedidos. ${oQueVai}, e não dá para desfazer.`,
      ),
      temPedidos &&
        h("p", { class: "campo__rotulo", id: "excluir-lista" }, `Pedidos que serão excluídos (${contar(pedidos.length, "pedido", "pedidos")}${cancelados ? `, ${contar(cancelados, "cancelado", "cancelados")}` : ""})`),
      // Sem tabindex: o navegador já deixa a lista alcançável pelo teclado (Tab + setas) quando ela passa da altura e rola.
      temPedidos && h("ul", { class: "historico historico--janela", "aria-labelledby": "excluir-lista" }, ...pedidos.map(itemDoPedido)),
      h(
        "div",
        { class: "campo" },
        // Só a palavra vai em negrito (<strong>); o resto da frase fica em peso normal, e por isso este rótulo não usa .campo__rotulo (que é semi-negrito).
        h("label", { for: "excluir-confirmar" }, "Para excluir, digite ", h("strong", {}, PALAVRA_DE_CONFIRMAR)),
        campo,
        h("p", { class: "campo__dica", id: "excluir-dica", hidden: true }),
      ),
      caixaDeErro,
      h(
        "div",
        { class: "dialogo__acoes" },
        h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Voltar"),
        botaoExcluir,
      ),
    );
    conteudo.append(form);

    async function excluir(evento) {
      evento.preventDefault();
      caixaDeErro.hidden = true;
      if (!palavraCerta()) {
        marcarCampo(campo, true, `Digite a palavra ${PALAVRA_DE_CONFIRMAR} para excluir.`);
        campo.focus();
        return;
      }
      marcarCampo(campo, false);
      await tela.salvando(
        form,
        caixaDeErro,
        async () => {
          const feito = await esperar(banco.rpc("excluir_mae_com_pedidos", { p_mae_id: id }));
          fechar();
          maes = null; // a lista precisa ser buscada de novo
          maeAberta = criancas = pedidosDaMae = null;
          esquecerPedidos(); // o quadro de Produção guardava os pedidos dela: na próxima vez ele busca de novo
          irParaLista();
          const junto = feito?.pedidos ? `, junto com ${contar(feito.pedidos, "pedido", "pedidos")}` : "";
          tela.avisar("ok", `${nome} foi excluída${junto}.`);
        },
        "Excluindo…",
      );
    }
  }, { perguntar: false });
}

async function excluirCrianca(crianca) {
  const sim = await confirmar({
    titulo: `Excluir ${crianca.nome}?`,
    texto: "A ficha de medidas e as anotações desta criança serão apagadas. Não dá para desfazer.",
    rotulo: "Sim, excluir",
  });
  if (!sim) return;

  try {
    await esperarAlteracao(banco.from("criancas").delete().eq("id", crianca.id).select("id"));
    maes = null; // a quantidade de crianças na lista mudou
    mostrarMae(true);
    tela.avisar("ok", `A ficha de ${crianca.nome} foi excluída.`);
  } catch (erro) {
    tela.avisar("erro", frasePara(erro, crianca.nome));
  }
}


// =============================================================================
// VISTA 3: CADASTRO DA CLIENTE (com a ficha de medidas dela, opcional)
// =============================================================================

function limparErrosMae() {
  marcarCampo(campoMaeNome, false);
  marcarCampo(campoMaeTelefone, false);
  caixaErroMae.hidden = true;
}

// Abre o formulário vazio (nova cliente) ou com os dados dela (editar).
function abrirFormMae(mae) {
  maeEditando = mae;
  digitacaoMae.zerar();
  tela.ir("form-mae");
  tituloFormMae.textContent = mae ? "Editar cliente" : "Nova cliente";
  textoVoltarMae.textContent = mae ? "Voltar para a ficha" : "Voltar para clientes"; // cadastro novo volta para a lista; edição, para a ficha dela
  formMae.reset();
  limparErrosMae();
  campoMaeNome.value = mae?.nome ?? "";
  campoMaeTelefone.value = mae ? formatarTelefone(mae.telefone) : "";
  fichaMae.preencher(mae?.medidas); // cliente nova ou sem medidas: tudo em branco e nenhuma peça marcada
  carregarRoupas(); // se a lista de roupas não carregou no login, tenta de novo (quando chegar, a ficha se refaz sem perder nada)

  // Guarda as medidas como estão agora: ao salvar, comparamos para saber se mudaram.
  medidasIniciaisMae = textoComparavel(fichaMae.ler().medidas);
  textoDataMedidasMae.textContent = mae?.medidas_em
    ? `Medidas de ${formatarData(mae.medidas_em)}. Se você mudar alguma medida, a data passa a ser a de hoje.`
    : "";
  campoMaeNome.focus();
}

async function salvarMae(evento) {
  evento.preventDefault(); // sem isto o navegador recarregaria a página
  limparErrosMae();

  const nome = campoMaeNome.value.trim();
  const { numeros, erro: erroDoTelefone } = lerTelefone(campoMaeTelefone.value);
  if (!nome) marcarCampo(campoMaeNome, true, "Digite o nome.");
  if (erroDoTelefone) marcarCampo(campoMaeTelefone, true, erroDoTelefone);
  const { medidas } = fichaMae.ler(); // marca os campos de medida com problema
  const primeiroComErro = formMae.querySelector(".campo--erro input");
  if (primeiroComErro) {
    primeiroComErro.focus(); // leva o cursor ao primeiro campo que precisa de ajuda
    return;
  }

  // Medidas digitadas numa peça que ficou de fora seriam apagadas ao salvar: ela precisa saber antes.
  if (!(await podeApagarOsEscondidos(fichaMae))) return;

  const editando = maeEditando;
  const dados = { nome, telefone: numeros, medidas, medidas_em: dataDasMedidas(medidas, medidasIniciaisMae, editando?.medidas_em) };
  await tela.salvando(formMae, caixaErroMae, async () => {
    if (editando) {
      [maeAberta] = await esperarAlteracao(banco.from("maes").update(dados).eq("id", editando.id).select(COLUNAS_MAE));
    } else {
      maeAberta = await esperar(banco.from("maes").insert(dados).select(COLUNAS_MAE).single());
    }
    maes = null; // a lista precisa ser buscada de novo
    mostrarMae(!editando); // cliente nova: sem crianças ainda; editada: as crianças continuam as mesmas
    tela.avisar("ok", editando ? "As alterações foram salvas." : `${nome} foi cadastrada. Agora é só adicionar as crianças dela.`);
  });
}


// =============================================================================
// VISTA 4: CADASTRO DA CRIANÇA (com a ficha de medidas)
// =============================================================================

function limparErrosCrianca() {
  marcarCampo(campoCriancaNome, false);
  marcarCampo(grupoFicha, false);
  caixaErroCrianca.hidden = true;
}

// Ela escolheu Menina ou Menino: a ficha de medidas mostra as peças que valem para essa escolha.
function aoEscolherFicha() {
  marcarCampo(grupoFicha, false);
  fichaMedidas.mostrarPara(formCrianca.elements.ficha.value);
}

// Abre o formulário vazio (nova criança) ou com os dados dela (editar).
function abrirFormCrianca(crianca) {
  criancaEditando = crianca;
  digitacaoCrianca.zerar();
  tela.ir("form-crianca");
  tituloFormCrianca.textContent = crianca ? "Editar criança" : "Nova criança";
  textoMaeDaCrianca.textContent = `Criança de ${maeAberta.nome}`;

  formCrianca.reset(); // limpa nome, anotações e a escolha de Menina/Menino
  limparErrosCrianca();
  fichaMedidas.limpar();
  if (crianca) {
    campoCriancaNome.value = crianca.nome;
    formCrianca.elements.ficha.value = crianca.ficha; // marca a opção certa
    campoAnotacoes.value = crianca.anotacoes ?? "";
    fichaMedidas.preencher(crianca.medidas);
  }
  fichaMedidas.mostrarPara(crianca?.ficha ?? "");
  carregarRoupas(); // se a lista de roupas não carregou no login, tenta de novo (quando chegar, a ficha se refaz sem perder nada)

  // Guarda as medidas como estão agora: ao salvar, comparamos para saber se mudaram.
  medidasIniciais = textoComparavel(fichaMedidas.ler().medidas);
  textoDataMedidas.textContent = crianca?.medidas_em
    ? `Medidas de ${formatarData(crianca.medidas_em)}. Se você mudar alguma medida, a data passa a ser a de hoje.`
    : "A data das medidas será a de hoje, quando você salvar.";
  campoCriancaNome.focus();
}

async function salvarCrianca(evento) {
  evento.preventDefault();
  limparErrosCrianca();

  // 1) Conferir o que foi digitado, ANTES de usar a internet.
  const nome = campoCriancaNome.value.trim();
  const ficha = formCrianca.elements.ficha.value; // "menina", "menino" ou "" (não escolheu)
  if (!nome) marcarCampo(campoCriancaNome, true, "Digite o nome da criança.");
  if (!ficha) marcarCampo(grupoFicha, true, "Escolha Menina ou Menino.");
  const { medidas } = ficha ? fichaMedidas.ler() : { medidas: {} }; // marca os campos de medida com problema
  const primeiroComErro = formCrianca.querySelector(".campo--erro input, .campo--erro textarea");
  if (primeiroComErro) {
    primeiroComErro.focus();
    return;
  }

  // 2) Medidas digitadas numa peça que ficou de fora (caixinha desmarcada ou peça que a ficha não tem)
  //    seriam apagadas ao salvar: ela precisa saber disso antes.
  if (!(await podeApagarOsEscondidos(fichaMedidas))) return;

  // 3) A data das medidas (hoje, a antiga ou nenhuma): ver dataDasMedidas.
  const editando = criancaEditando;
  const medidasEm = dataDasMedidas(medidas, medidasIniciais, editando?.medidas_em);

  // 4) Salvar no banco.
  const dados = { nome, ficha, medidas, medidas_em: medidasEm, anotacoes: campoAnotacoes.value.trim() || null };
  await tela.salvando(formCrianca, caixaErroCrianca, async () => {
    if (editando) await esperarAlteracao(banco.from("criancas").update(dados).eq("id", editando.id).select("id"));
    else await esperar(banco.from("criancas").insert({ ...dados, mae_id: maeAberta.id }));
    maes = null; // a quantidade de crianças na lista mudou
    mostrarMae(true);
    tela.avisar("ok", editando ? `Alterações de ${nome} salvas.` : `Criança cadastrada: ${nome}.`); // frases sem "o/a": o nome pode ser de menino ou de menina
  });
}


// =============================================================================
// LIGAÇÕES (o que acontece quando ela clica) E LIMPEZA
// =============================================================================

campoBusca.addEventListener("input", desenharLista);
$("#botao-nova-mae").addEventListener("click", () => abrirFormMae(null));
$("#botao-voltar-lista").addEventListener("click", irParaLista);
botaoWhatsapp.addEventListener("click", () => tela.whatsapp(maeAberta.telefone));
$("#botao-editar-mae").addEventListener("click", () => abrirFormMae(maeAberta));
$("#botao-excluir-mae").addEventListener("click", excluirMae);
$("#botao-nova-crianca").addEventListener("click", () => abrirFormCrianca(null));
formMae.addEventListener("submit", salvarMae);
// Em cada formulário, "Cancelar" (embaixo) e "Voltar" (no alto) fazem a mesma coisa.
const sairDoFormMae = async () => {
  if (await digitacaoMae.podeSair()) maeEditando ? mostrarMae(false) : irParaLista();
};
$("#botao-cancelar-mae").addEventListener("click", sairDoFormMae);
$("#botao-voltar-mae").addEventListener("click", sairDoFormMae);
formCrianca.addEventListener("submit", salvarCrianca);
const sairDoFormCrianca = async () => (await digitacaoCrianca.podeSair()) && mostrarMae(false);
$("#botao-cancelar-crianca").addEventListener("click", sairDoFormCrianca);
$("#botao-voltar-crianca").addEventListener("click", sairDoFormCrianca);
grupoFicha.addEventListener("change", aoEscolherFicha);

// Ao sair do programa: esquece tudo o que estava na tela (os dados das clientes não ficam esperando).
export function resetarClientes() {
  maes = maeAberta = criancas = pedidosDaMae = maeEditando = criancaEditando = null;
  campoBusca.value = "";
  textoContagem.textContent = "";
  listaMaes.replaceChildren();
  listaCriancas.replaceChildren();
  listaPedidos.replaceChildren();
  erroPedidos.hidden = true;
  formMae.reset();
  formCrianca.reset();
  fichaMedidas.limpar();
  fichaMedidas.mostrarPara("");
  fichaMae.limpar();
  tela.ir("lista"); // volta para a lista e descarta respostas que ainda estavam a caminho
}
