// Tela de Produção (Etapa 7): o quadro com as 4 colunas (Aprovados, Em Produção, Finalizado, Entregue)
// e os cartões dos pedidos. O formulário de novo pedido fica em js/novo-pedido.js.
//
// A tela tem 2 "vistas" (blocos <div data-vista="..."> do index.html), uma por vez:
//   quadro ─→ novo (formulário de novo pedido) ─→ volta para o quadro
//
// Como o quadro funciona: guardamos a lista de pedidos na variável `pedidos` e SEMPRE desenhamos o quadro
// inteiro a partir dela (desenharQuadro). Quando algo muda (mover, quitar...), primeiro o banco grava; só
// depois de dar certo mudamos `pedidos` e desenhamos de novo. Assim a tela nunca mostra o que não foi salvo.
// Como os cartões nascem de novo a cada desenho, quem os faz deslizar até o lugar novo (e o pedido recém-criado chegar aparecendo)
// é o js/animacoes.js: desenharQuadro anota onde eles estavam antes de desenhar e o animador os leva do lugar antigo ao novo.
// A setinha do alto de cada cartão o MINIMIZA (só o nome, o selo e a data continuam à vista) ou o expande: veja "Minimizar o cartão", mais abaixo.
import { anotarPosicoes, animarCartoes, deslizarCorpo } from "./animacoes.js";
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { esperar, esperarAlteracao } from "./erros.js";
import { confirmar } from "./dialogo.js";
import { abrirJanela } from "./janela.js";
import { imprimirFicha } from "./impressao.js";
import { criarTela } from "./tela.js";
import { carregarRoupas, montarLeitura } from "./medidas.js";
import { montarEditorDeMateriais } from "./materiais.js";
import { adicionarProduto, editarPedido } from "./janela-pedido.js";
import { iniciarNovoPedido } from "./novo-pedido.js";
import { centavos, contar, emReais, formatarDataCurta, formatarReais, hoje, linkDoWhatsApp, porNome } from "./formatos.js";
import { ETAPAS, NOME_DA_ETAPA, SEM_CADASTRO, agruparMateriais, estaAtrasado, faltaPagar, porEntrega, porPrazo, situacaoDoPrazo, totalMateriais, totalPago } from "./pedidos.js";

// ---------- Peças da página ----------
const $ = (seletor) => document.querySelector(seletor);

const tela = criarTela("producao", "quadro");
const quadro = $("#quadro");
const resumo = $("#producao-resumo");
const anuncio = $("#producao-anuncio"); // frase só para o leitor de tela (não aparece)

// O que pedimos ao banco para cada cartão: o pedido; a mãe e a criança (uma de cada; o pedido da própria cliente não tem criança e o
// banco manda null no lugar dela: veja `carregarQuadro`); os pagamentos e os materiais (listas).
const COLUNAS =
  "id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, etapa, entregue_em, criado_em, mae_id, crianca_id, cliente_avulsa, " +
  "maes(nome, telefone), criancas(nome), pagamentos(id, valor, data, tipo), materiais_pedido(id, nome, valor, produto)";
const LIMITE_ENTREGUES = 30; // a coluna Entregue mostra só os mais recentes e, por mais antigos que sejam, os que ainda têm saldo a receber

// ---------- O que a tela sabe no momento ----------
let pedidos = null; // os pedidos do quadro; null = ainda não carregou
const ocupados = new Set(); // pedidos com uma gravação a caminho: os botões do cartão ficam desativados
const comMateriaisAbertos = new Set(); // cartões com a lista de materiais aberta (o quadro, ao ser desenhado de novo, não as fecha)
const CHAVE_DOS_MINIMIZADOS = "ternura-cartoes-minimizados"; // onde, neste computador, fica guardado quais cartões ela minimizou
const minimizados = lerMinimizados(); // os pedidos com o cartão minimizado (veja "Minimizar o cartão", mais abaixo)
let gravacoes = 0; // sobe a cada gravação que deu certo: uma busca que estava a caminho ficou velha e é refeita
let pedidoNovo = null; // o número do pedido que ela acabou de criar: quando o cartão dele aparecer no quadro, ele chega com animação
let recemQuitado = null; // o pedido que ela acabou de marcar como quitado: o "Pago" dele chega com um estalo (só no próximo desenho)
let posicoesDeAntes = null; // onde os cartões estavam antes do último desenho do quadro, até a animação deles começar (js/animacoes.js)

const novoPedido = iniciarNovoPedido(tela, (nomeDaCrianca, idDoPedido) => {
  tela.ir("quadro");
  if (idDoPedido) pedidoNovo = idDoPedido; // sem número é porque ela cancelou
  mostrarProducao(); // desenha o que já temos e busca no banco (o pedido novo aparece em Aprovados)
  if (nomeDaCrianca) tela.avisar("ok", `Pedido de ${nomeDaCrianca} criado. Ele está na coluna Aprovados.`);
});


// =============================================================================
// CARREGAR E DESENHAR O QUADRO
// =============================================================================

// Busca no banco os pedidos que aparecem no quadro: os que estão em andamento e os entregues que ela ainda não arquivou.
// `manterAviso`: não apagar o aviso de erro que já está no topo (depois de uma gravação que falhou).
async function carregarQuadro(manterAviso = false) {
  const minha = tela.versao;
  const marca = gravacoes;
  // Ficam fora do quadro os pedidos cancelados (Etapa 9) e os arquivados (botão "Arquivar" da coluna Entregue): continuam no banco e em Vendas.
  const consulta = () => banco.from("pedidos").select(COLUNAS).eq("status", "ativo").is("arquivado_em", null);
  try {
    const [emAndamento, entregues] = await Promise.all([
      esperar(consulta().neq("etapa", "entregue")),
      esperar(consulta().eq("etapa", "entregue").order("entregue_em", { ascending: false })), // todos: quem escolhe os que aparecem é `coluna`
    ]);
    if (minha !== tela.versao) return; // ela já foi para outra vista: esta resposta não vale mais
    if (marca !== gravacoes) return carregarQuadro(manterAviso); // algo foi gravado enquanto a resposta vinha: ela já está velha
    // O pedido que já estava na memória recebe os dados novos em vez de ser trocado por outro: uma pergunta ou janela aberta antes de a
    // resposta chegar ("Marcar como quitado?", "Editar pedido") guarda esse mesmo objeto, e o que ela gravar tem de aparecer no quadro.
    const naMemoria = new Map(pedidos?.map((pedido) => [pedido.id, pedido]));
    pedidos = [...emAndamento, ...entregues].map((novo) => Object.assign(naMemoria.get(novo.id) ?? {}, novo));
    for (const pedido of pedidos) {
      pedido.materiais_pedido.sort(porNome); // a lista de materiais sempre em ordem alfabética
      // Pedido da própria cliente (sem criança): o cartão e as frases usam `criancas.nome`, então o "nome" do pedido passa a ser o da cliente.
      // Este é o único lugar por onde o quadro recebe pedidos do banco (as gravações mexem nos mesmos objetos), por isso basta aqui.
      // Venda sem cliente cadastrada (Registrar venda antiga): `maes` também vem vazio, e o nome é o que foi digitado (ou "Cliente sem cadastro").
      pedido.criancas ??= { nome: pedido.maes?.nome ?? pedido.cliente_avulsa ?? SEM_CADASTRO };
    }
    if (!manterAviso) tela.limparAvisoDeErro();
    desenharQuadro();
  } catch (erro) {
    if (minha !== tela.versao) return;
    if (pedidos === null) resumo.textContent = ""; // tira o "Carregando…"
    tela.avisar("erro", erro.message, () => carregarQuadro());
  }
}

// Escreve o resumo do topo e as 4 colunas na tela.
function desenharQuadro() {
  if (pedidos === null) {
    resumo.textContent = "Carregando…";
    quadro.replaceChildren();
    return;
  }
  const emAndamento = pedidos.filter((pedido) => pedido.etapa !== "entregue");
  const atrasados = emAndamento.filter((pedido) => estaAtrasado(pedido)).length;
  if (!pedidos.length) {
    resumo.textContent = "Não há pedidos no quadro. Clique em “Novo pedido” para criar um.";
  } else {
    resumo.replaceChildren(
      `${contar(emAndamento.length, "pedido em andamento", "pedidos em andamento")} · `,
      atrasados ? h("span", { class: "selo selo--erro" }, contar(atrasados, "atrasado", "atrasados")) : "nenhum atrasado",
    );
  }
  // Onde cada cartão está agora (os de depois nascem no lugar certo, e a animação os leva do lugar de antes). Se o quadro for desenhado
  // duas vezes seguidas, vale o lugar de antes do PRIMEIRO desenho: o do segundo já é o lugar novo.
  posicoesDeAntes ??= anotarPosicoes(quadro);
  quadro.replaceChildren(...ETAPAS.map(coluna));
  recemQuitado = null; // o estalo do "Pago" acontece uma vez só
  // A animação começa um instante depois, quando quem chamou esta função já terminou o que tinha a fazer. Por exemplo, levar o teclado
  // ao botão do cartão: se o cartão foi parar fora da janela, é esse foco que rola a página até ele, e o deslize já conta com isso.
  queueMicrotask(() => {
    if (!posicoesDeAntes) return; // um desenho logo antes deste já cuidou da animação
    const antes = posicoesDeAntes;
    posicoesDeAntes = null;
    if (animarCartoes(quadro, antes, pedidoNovo)) pedidoNovo = null; // o pedido novo chegou: não precisa mais lembrar dele
  });
}

function coluna(etapa) {
  const doDia = pedidos.filter((pedido) => pedido.etapa === etapa.id);
  const entregue = etapa.id === "entregue";
  // Entregue com saldo aparece sempre: é no cartão que ela marca o pagamento.
  const cartoes = entregue ? doDia.sort(porEntrega).filter((pedido, posicao) => posicao < LIMITE_ENTREGUES || faltaPagar(pedido) > 0) : doDia.sort(porPrazo);
  return h(
    "section",
    { class: `coluna ${etapa.classe}`, "aria-label": etapa.nome, "data-etapa": etapa.id }, // data-etapa: a coluna que recebe um cartão arrastado sabe qual é
    h("h2", { class: "coluna__topo" }, etapa.nome, h("span", { class: "coluna__contagem" }, cartoes.length)),
    cartoes.length ? cartoes.map(cartao) : h("p", { class: "coluna__vazia" }, "Nenhum pedido aqui."),
    cartoes.length < doDia.length ? h("p", { class: "coluna__vazia" }, `Aparecem só os ${LIMITE_ENTREGUES} entregues mais recentes e os que ainda têm valor a receber.`) : null,
  );
}

// O cartão de um pedido. Os botões levam `data-acao` para o teclado voltar ao mesmo botão depois de mexer
// no quadro, e um aria-label que diz de quem é o pedido (senão o leitor de tela leria só "Voltar, Voltar...").
// `draggable`: o cartão também pode ser arrastado para outra coluna (veja "Arrastar o cartão", mais abaixo).
// O "corpo" (tudo o que vem depois do nome e da data) é o que a setinha do alto esconde (veja "Minimizar o cartão", mais abaixo).
function cartao(pedido) {
  const crianca = pedido.criancas.nome;
  const mae = pedido.maes;
  const entregue = pedido.etapa === "entregue";
  const prazo = situacaoDoPrazo(pedido.prazo_entrega);
  const falta = faltaPagar(pedido);
  const ocupado = ocupados.has(pedido.id);
  const indice = ETAPAS.findIndex((etapa) => etapa.id === pedido.etapa);
  const minimizado = minimizados.has(pedido.id); // minimizado: só o nome, o selo e a data aparecem

  return h(
    "article",
    { class: "pedido", "data-pedido": pedido.id, draggable: "true" },
    h(
      "div",
      { class: "pedido__topo" },
      h("h3", { class: "pedido__nome" }, crianca),
      entregue ? null : h("span", { class: `selo selo--${prazo.tipo}` }, prazo.texto),
      // A setinha que minimiza o cartão (ou o expande). É só ícone, a pedido do Johan: o nome dela está no aria-label e no title.
      h(
        "button",
        {
          class: "botao botao--discreto botao--pequeno botao--icone pedido__minimizar",
          type: "button",
          "data-acao": "minimizar",
          "aria-label": `Detalhes do pedido de ${crianca}`, // o nome não muda: quem diz se está aberto ou fechado é o aria-expanded
          "aria-expanded": String(!minimizado),
          "aria-controls": `corpo-${pedido.id}`,
          title: minimizado ? "Expandir o cartão" : "Minimizar o cartão",
          onclick: (evento) => alternarMinimizado(pedido, evento.currentTarget.closest(".pedido")),
        },
        icone("chevron-baixo"),
      ),
    ),
    h("p", { class: "pedido__entrega" }, entregue ? `Entregue ${formatarDataCurta(pedido.entregue_em)}` : `Entrega ${formatarDataCurta(pedido.prazo_entrega)}`),
    h(
      "div",
      { class: "pedido__corpo", id: `corpo-${pedido.id}`, hidden: minimizado },
      h(
        "div",
        { class: "pedido__mae" },
        h("p", { class: "pedido__apoio" }, !mae ? "Venda sem cliente cadastrada" : pedido.crianca_id === null ? "Pedido da própria cliente" : `Mãe: ${mae.nome}`),
        // Sem cliente cadastrada não há ficha de medidas para ver.
        mae
          ? h(
              "button",
              { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "medidas", "aria-label": `Ver medidas de ${crianca}`, disabled: ocupado, onclick: () => verMedidas(pedido) },
              icone("medidas"),
              "Ver medidas",
            )
          : null,
      ),
      h("p", {}, `${pedido.produto} · ${pedido.quantidade} un.`),
      h(
        "dl",
        { class: "pedido__valores" },
        h("div", {}, h("dt", {}, "Valor total"), h("dd", {}, formatarReais(centavos(pedido.valor_total)))),
        h("div", {}, h("dt", {}, "Falta pagar"), h("dd", {}, falta > 0 ? formatarReais(falta) : seloPago(pedido))),
      ),
      falta > 0
        ? h(
            "button",
            { class: "botao botao--contorno botao--pequeno", type: "button", "data-acao": "quitar", "aria-label": `Marcar como quitado o pedido de ${crianca}`, disabled: ocupado, onclick: () => quitar(pedido) },
            icone("check"),
            "Marcar como quitado",
          )
        : null,
      blocoDeMateriais(pedido, ocupado),
      h(
        "div",
        { class: "pedido__acoes" },
        // Na última coluna (Entregue) não há para onde "Avançar": no lugar dele fica o "Arquivar", que tira o pedido do quadro.
        // Ele só vale para o pedido pago (veja arquivarPedido); sem isso, a frase embaixo explica o que fazer.
        h(
          "div",
          { class: "pedido__mover" },
          botaoMover(pedido, indice, -1),
          entregue ? botaoArquivar(pedido, falta <= 0) : botaoMover(pedido, indice, 1),
          entregue && falta > 0 ? h("p", { class: "pedido__apoio", id: `dica-arquivar-${pedido.id}` }, "Para arquivar, marque o pedido como quitado.") : null,
        ),
        linkDoWhatsApp(mae?.telefone)
          ? h(
              "button",
              { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "whatsapp", "aria-label": `Conversar com ${mae.nome} no WhatsApp`, onclick: () => tela.whatsapp(mae.telefone) },
              icone("whatsapp"),
              "WhatsApp",
            )
          : null,
        // A ficha do pedido (entrega, medidas, valores e materiais) para ter no papel. É só leitura: o botão não espera as gravações do cartão.
        h(
          "button",
          { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "imprimir", "aria-label": `Imprimir a ficha do pedido de ${crianca}`, onclick: (evento) => tela.imprimindo(evento.currentTarget, () => imprimirFicha(pedido.id)) },
          icone("imprimir"),
          "Imprimir",
        ),
        h(
          "button",
          { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "editar", "aria-label": `Editar o pedido de ${crianca}`, disabled: ocupado, onclick: () => editarDadosDoPedido(pedido) },
          icone("editar"),
          "Editar pedido",
        ),
        h(
          "button",
          { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "adicionar", "aria-label": `Adicionar um produto ao pedido de ${crianca}`, disabled: ocupado, onclick: () => adicionarAoPedido(pedido) },
          icone("mais"),
          "Adicionar produto",
        ),
        h(
          "button",
          { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "excluir", "aria-label": `Excluir o pedido de ${crianca}`, disabled: ocupado, onclick: () => excluirPedido(pedido) },
          icone("excluir"),
          "Excluir",
        ),
      ),
    ),
  );
}

// "Voltar" (passo -1) e "Avançar" (passo +1). Na primeira e na última coluna um deles fica desativado.
// O selo "Pago", com a marquinha de certo. No pedido que ACABOU de ser quitado ele chega com um estalo e a marquinha se desenha (selo--estalo no
// styles.css); nos outros, aparece parado.
function seloPago(pedido) {
  return h("span", { class: pedido.id === recemQuitado ? "selo selo--ok selo--estalo" : "selo selo--ok" }, icone("check"), "Pago");
}

function botaoMover(pedido, indice, passo) {
  const alvo = ETAPAS[indice + passo]; // sem alvo = não há para onde ir
  const voltar = passo < 0;
  return h(
    "button",
    {
      // Redesign: "Avançar" é a ação principal do cartão (botão cheio); "Voltar" fica de contorno, para os dois não competirem.
      class: voltar ? "botao botao--contorno botao--pequeno" : "botao botao--pequeno",
      type: "button",
      "data-acao": voltar ? "voltar" : "avancar",
      "aria-label": alvo ? `${voltar ? "Voltar" : "Avançar"} o pedido de ${pedido.criancas.nome} para ${alvo.nome}` : null,
      disabled: !alvo || ocupados.has(pedido.id),
      onclick: () => mover(pedido, alvo, voltar ? "voltar" : "avancar"),
    },
    voltar ? [icone("voltar"), "Voltar"] : ["Avançar", icone("avancar")],
  );
}

// "Arquivar" (só na coluna Entregue): tira o pedido do quadro, sem apagar nada. Fica desativado enquanto falta pagar: depois de
// arquivado o pedido some daqui, e é aqui que se marca o pagamento e se mexe nos materiais.
function botaoArquivar(pedido, quitado) {
  return h(
    "button",
    {
      class: "botao botao--pequeno", // redesign: na coluna Entregue, "Arquivar" ocupa o lugar do "Avançar" e é cheio como ele
      type: "button",
      "data-acao": "arquivar",
      "aria-label": `Arquivar o pedido de ${pedido.criancas.nome}`,
      "aria-describedby": quitado ? null : `dica-arquivar-${pedido.id}`, // o leitor de tela lê o motivo junto com o botão
      disabled: !quitado || ocupados.has(pedido.id),
      onclick: () => arquivarPedido(pedido),
    },
    "Arquivar",
    icone("arquivar"),
  );
}

// A lista de materiais do cartão. Pedido com um produto só (nenhum material tem produto marcado): a lista de sempre. Pedido com mais de um
// produto: um bloco por produto, com o nome, o subtotal e os materiais dele (os sem produto ficam em "Outros materiais").
function listaDeMateriais(pedido) {
  const lista = pedido.materiais_pedido;
  if (!lista.length) return h("p", { class: "pedido__apoio" }, "Nenhum material anotado.");
  const itens = (materiais) => h("ul", {}, materiais.map((material) => h("li", {}, h("span", {}, material.nome), h("span", {}, formatarReais(centavos(material.valor))))));
  const grupos = agruparMateriais(lista, pedido.produto);
  if (!grupos.some((grupo) => grupo.produto !== null)) return itens(lista);
  return h(
    "div",
    { class: "pedido__grupos" },
    grupos.map((grupo) => h("div", {}, h("p", { class: "pedido__grupo" }, h("span", {}, grupo.produto ?? "Outros materiais"), h("span", {}, formatarReais(grupo.total))), itens(grupo.itens))),
  );
}

// "Materiais: R$ 96,00": abre e fecha sozinho (<details>) e mostra a lista, com o botão de editar.
function blocoDeMateriais(pedido, ocupado) {
  const lista = pedido.materiais_pedido;
  return h(
    "details",
    {
      class: "pedido__materiais",
      open: comMateriaisAbertos.has(pedido.id),
      // Lembra quais listas estão abertas: o quadro é desenhado de novo a cada gravação e não pode fechá-las.
      ontoggle: (evento) => {
        if (evento.target.open) comMateriaisAbertos.add(pedido.id);
        else comMateriaisAbertos.delete(pedido.id);
      },
    },
    h("summary", {}, lista.length ? `Materiais: ${formatarReais(totalMateriais(pedido))}` : "Materiais: nenhum"),
    listaDeMateriais(pedido),
    h(
      "button",
      { class: "botao botao--discreto botao--pequeno", type: "button", "data-acao": "materiais", "aria-label": `${lista.length ? "Editar" : "Adicionar"} materiais do pedido de ${pedido.criancas.nome}`, disabled: ocupado, onclick: () => editarMateriais(pedido) },
      icone("editar"),
      lista.length ? "Editar materiais" : "Adicionar materiais",
    ),
  );
}

// Mostra o quadro com o que já temos e confere no banco. (Roda também quando ela clica na aba Produção.)
export function mostrarProducao() {
  if (tela.vista !== "quadro") return; // no meio de um novo pedido: deixa como está
  desenharQuadro();
  carregarQuadro();
}


// =============================================================================
// O QUE ACONTECE QUANDO ELA CLICA NUM CARTÃO
// =============================================================================

const cartaoDe = (id) => quadro.querySelector(`[data-pedido="${id}"]`);

// Depois que o quadro é desenhado de novo, o botão que ela tinha apertado já não existe: o teclado volta para
// o mesmo botão do cartão novo (ou para "Voltar", se aquele ficou desativado, como o "Avançar" do último passo).
function focarNoCartao(id, acao) {
  const cartaoNovo = cartaoDe(id);
  const botao = cartaoNovo?.querySelector(`[data-acao="${acao}"]:not(:disabled)`) ?? cartaoNovo?.querySelector('[data-acao="voltar"]:not(:disabled)');
  botao?.focus();
}

// Roda uma gravação do cartão. Enquanto espera, os botões dele ficam desativados (ninguém clica duas vezes).
// `acao`: o botão (data-acao) para onde o teclado volta depois; null = não mexe no foco (foi o mouse que arrastou).
// `tarefa` vai ao banco e, SÓ depois de dar certo, atualiza `pedidos`. Se falhar, a frase de erro aparece no topo.
// `recarregarSeFalhar`: depois de um erro, busca o quadro de novo, porque a gravação pode ter chegado ao banco
// mesmo sem a resposta ter voltado (e quem recebeu "Marcar como quitado" não pode clicar duas vezes sem ver isso).
async function agir(pedido, acao, tarefa, recarregarSeFalhar = false) {
  if (ocupados.has(pedido.id)) return;
  ocupados.add(pedido.id);
  for (const botao of cartaoDe(pedido.id)?.querySelectorAll("button") ?? []) botao.disabled = true;
  // Redesign: o cartão MOSTRA que está gravando (contorno rosa, ponteiro de espera e, no botão apertado, uma rodinha no lugar do
  // ícone). Só aparência: os cliques continuam recusados até o banco responder. O quadro é desenhado de novo no fim, e o cartão
  // novo já nasce sem isso.
  const cartaoAtual = cartaoDe(pedido.id);
  cartaoAtual?.setAttribute("aria-busy", "true");
  if (acao) cartaoAtual?.querySelector(`[data-acao="${acao}"]`)?.classList.add("botao--carregando");
  let deuCerto = false;
  try {
    await tarefa();
    deuCerto = true;
    gravacoes++;
    tela.limparAvisoDeErro(); // um erro de antes não faz mais sentido
  } catch (erro) {
    tela.avisar("erro", erro.message); // a tela rola até a frase de erro, no topo
    if (recarregarSeFalhar) carregarQuadro(true);
  }
  ocupados.delete(pedido.id);
  desenharQuadro();
  // Com erro o foco não volta para o cartão: a tela ficaria rolando de volta para ele e a frase de erro sairia da vista.
  if (deuCerto && acao) focarNoCartao(pedido.id, acao);
}

// Voltar / Avançar / arrastar o cartão: grava a etapa de destino (não "uma a mais": se ela clicar de novo, o
// resultado é o mesmo). A data de entrega só existe na etapa Entregue: ao entrar nela vira hoje; ao sair, é apagada.
function mover(pedido, alvo, acao) {
  return agir(pedido, acao, async () => {
    const dataDeEntrega = alvo.id === "entregue" ? hoje() : null;
    await esperarAlteracao(banco.from("pedidos").update({ etapa: alvo.id, entregue_em: dataDeEntrega }).eq("id", pedido.id).select("id"));
    pedido.etapa = alvo.id;
    pedido.entregue_em = dataDeEntrega;
    anuncio.textContent = `${pedido.criancas.nome}: ${NOME_DA_ETAPA[alvo.id]}.`; // o leitor de tela diz para onde o cartão foi
  });
}

// Marcar como quitado: registra um pagamento com o que falta. Pede confirmação porque, por enquanto, não há
// como apagar um pagamento.
// O número do pagamento nasce aqui e fica no pedido até dar certo: se a internet cair DEPOIS de o banco gravar e a resposta se perder,
// o segundo clique manda o MESMO número e o banco recusa a duplicata (erro 23505), como no novo pedido (js/novo-pedido.js).
async function quitar(pedido) {
  const falta = faltaPagar(pedido);
  const sim = await confirmar({
    titulo: "Marcar como quitado?",
    texto: `Isto registra o pagamento dos ${formatarReais(falta)} que faltam no pedido de ${pedido.criancas.nome}. Não dá para desfazer.`,
    rotulo: "Sim, quitar",
    perigo: false, // não apaga nada: botão rosa, não vermelho
  });
  if (!sim) return;
  if (faltaPagar(pedido) !== falta) { // o quadro foi atualizado com a pergunta aberta: o valor que ela confirmou já não é o que falta
    tela.avisar("erro", `O valor que falta no pedido de ${pedido.criancas.nome} mudou enquanto a pergunta estava aberta. Nada foi registrado: confira o cartão.`);
    return;
  }
  await agir(
    pedido,
    "quitar",
    async () => {
      pedido.idDaQuitacao ??= crypto.randomUUID();
      try {
        await esperar(banco.from("pagamentos").insert({ id: pedido.idDaQuitacao, pedido_id: pedido.id, valor: emReais(falta), tipo: "quitacao" }));
      } catch (erro) {
        if (erro.codigo !== "23505") throw erro; // 23505 = já estava registrado
      }
      delete pedido.idDaQuitacao;
      pedido.pagamentos.push({ valor: emReais(falta), data: hoje(), tipo: "quitacao" }); // com data e tipo: a janela "Editar pedido" lista esses pagamentos
      recemQuitado = pedido.id; // o próximo desenho mostra o "Pago" chegando com um estalo
    },
    true,
  );
}

// Excluir pedido: apaga o pedido e, junto, os pagamentos e os materiais dele (o banco leva os dois: ON DELETE CASCADE).
// Pede confirmação porque não dá para desfazer. Serve para um pedido lançado por engano; para a cliente que desiste de um
// pedido de verdade, a Etapa 9 traz o "Cancelar", que mantém o pedido no histórico.
async function excluirPedido(pedido) {
  const crianca = pedido.criancas.nome;
  const pago = totalPago(pedido);
  const sim = await confirmar({
    titulo: `Excluir o pedido de ${crianca}?`,
    texto:
      `${pedido.produto}, ${formatarReais(centavos(pedido.valor_total))}. ` +
      (pago > 0 ? `Já foram pagos ${formatarReais(pago)}. ` : "") +
      "O pedido, com os pagamentos e os materiais dele, será apagado. Não dá para desfazer.",
    rotulo: "Sim, excluir",
  });
  if (!sim) return;

  let excluido = false;
  await agir(
    pedido,
    "excluir",
    async () => {
      await esperarAlteracao(banco.from("pedidos").delete().eq("id", pedido.id).select("id"));
      pedidos = pedidos.filter((outro) => outro !== pedido);
      comMateriaisAbertos.delete(pedido.id);
      excluido = true;
      tela.avisar("ok", `O pedido de ${crianca} foi excluído.`);
    },
    true,
  );
  // O botão que ela apertou deixou de existir: o teclado vai para o título do quadro (ele não é refeito).
  if (excluido) quadro.closest("[data-vista]").querySelector('[tabindex="-1"]')?.focus();
}

// Arquivar pedido: tira o pedido entregue do quadro para a coluna Entregue não ficar acumulando pedidos antigos. NÃO apaga nada:
// o pedido continua em Vendas (no mês em que foi feito, e nos números de lá) e no histórico da cliente; no banco ele só ganha a data
// em `arquivado_em`. Os textos dizem "no mês em que foi feito" porque a tela Vendas abre no mês atual e lista os pedidos pela data em
// que foram feitos: um pedido de novembro arquivado em dezembro só aparece lá quando ela muda o período.
// Só vale para o pedido já pago: depois de arquivado não há mais como marcar pagamento nem editar materiais (isso só se faz
// no cartão do quadro), e o que faltasse receber ficaria em "A receber" para sempre.
async function arquivarPedido(pedido) {
  if (faltaPagar(pedido) > 0) return; // o botão já fica desativado; esta conferência é a segunda trava
  const crianca = pedido.criancas.nome;
  const sim = await confirmar({
    titulo: `Arquivar o pedido de ${crianca}?`,
    texto:
      "O pedido sai do quadro de Produção, mas continua no histórico da cliente e em Vendas, no mês em que foi feito. " +
      "Depois de arquivado, não dá para mexer nos pagamentos nem nos materiais dele pelo programa.",
    rotulo: "Sim, arquivar",
    perigo: false, // não apaga nada: botão rosa, não vermelho
    icone: "arquivar",
  });
  if (!sim) return;

  let arquivado = false;
  await agir(
    pedido,
    "arquivar",
    async () => {
      await esperarAlteracao(banco.from("pedidos").update({ arquivado_em: hoje() }).eq("id", pedido.id).select("id"));
      pedidos = pedidos.filter((outro) => outro !== pedido);
      comMateriaisAbertos.delete(pedido.id);
      arquivado = true;
      tela.avisar("ok", `O pedido de ${crianca} foi arquivado. Ele continua em Vendas, no mês em que foi feito.`);
    },
    true,
  );
  // O botão que ela apertou deixou de existir: o teclado vai para o título do quadro (ele não é refeito).
  if (arquivado) quadro.closest("[data-vista]").querySelector('[tabindex="-1"]')?.focus();
}

// Ver medidas: abre uma janela com a ficha da criança (ou a da cliente, no pedido da própria cliente). As medidas são buscadas
// na hora (o quadro não as carrega).
function verMedidas(pedido) {
  abrirJanela(`Medidas de ${pedido.criancas.nome}`, (conteudo, fechar) => {
    const ficha = h("div", { class: "pilha" });
    conteudo.append(ficha, h("div", { class: "dialogo__acoes" }, h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Fechar")));

    async function carregar() {
      ficha.replaceChildren(h("p", { class: "suave", role: "status" }, "Carregando…"));
      try {
        // A ficha da cliente não tem anotações (só a da criança).
        const consulta = pedido.crianca_id === null
          ? banco.from("maes").select("medidas, medidas_em").eq("id", pedido.mae_id)
          : banco.from("criancas").select("medidas, medidas_em, anotacoes").eq("id", pedido.crianca_id);
        const dados = await esperar(consulta.single());
        await carregarRoupas(); // os nomes das roupas e das medidas vêm da lista (nunca falha: sem ela vale a padrão)
        ficha.replaceChildren(montarLeitura(dados));
      } catch (erro) {
        ficha.replaceChildren(
          h(
            "div",
            { class: "mensagem mensagem--erro", role: "alert" },
            icone("alerta"),
            h("span", {}, erro.message),
            h("button", { class: "botao botao--contorno botao--pequeno", type: "button", onclick: carregar }, "Tentar de novo"),
          ),
        );
      }
    }
    carregar();
  });
}

// Editar pedido: a janela (js/janela-pedido.js) para corrigir produto, quantidade, valor, forma, prazo e pagamentos. Quem grava é a função
// salvar_pedido do banco; depois de dar certo, o pedido que está na memória recebe os dados novos e o quadro é desenhado de novo.
function editarDadosDoPedido(pedido) {
  if (ocupados.has(pedido.id)) return;
  editarPedido(pedido, { tela, aoSalvar: (dados) => aplicarDados(pedido, dados, "editar", `O pedido de ${pedido.criancas.nome} foi atualizado.`) });
}

// Adicionar produto: a janela soma mais um produto ao MESMO pedido (mesma gravação, salvar_pedido).
function adicionarAoPedido(pedido) {
  if (ocupados.has(pedido.id)) return;
  adicionarProduto(pedido, { tela, aoSalvar: (dados) => aplicarDados(pedido, dados, "adicionar", `Produto adicionado ao pedido de ${pedido.criancas.nome}.`) });
}

// Depois de o banco gravar: o pedido que está na memória recebe os dados novos e o quadro é desenhado de novo.
function aplicarDados(pedido, dados, acao, aviso) {
  pedido.produto = dados.produto;
  pedido.quantidade = dados.quantidade;
  pedido.valor_total = dados.valor_total;
  pedido.forma_pagamento = dados.forma_pagamento;
  pedido.prazo_entrega = dados.prazo_entrega;
  pedido.pagamentos = dados.pagamentos.map(({ valor, data, tipo }) => ({ valor, data, tipo }));
  if (dados.materiais) pedido.materiais_pedido = dados.materiais.map((material) => ({ ...material })).sort(porNome); // null = os materiais não mudaram
  gravacoes++;
  tela.avisar("ok", aviso);
  desenharQuadro();
  focarNoCartao(pedido.id, acao);
}

// Editar materiais: a janela com a lista (nome + valor), para acrescentar ou corrigir. Salvar troca a lista inteira.
function editarMateriais(pedido) {
  abrirJanela(`Materiais de ${pedido.criancas.nome}`, (conteudo, fechar) => {
    const raiz = h("div");
    // Pedido já dividido em produtos: cada linha mostra o campo "Produto" (com os nomes já usados de sugestão), para não perder a divisão.
    const produtos = [...new Set(pedido.materiais_pedido.map((material) => material.produto).filter(Boolean))];
    const editor = montarEditorDeMateriais(raiz, { comProduto: produtos.length > 0, produtos });
    editor.preencher(pedido.materiais_pedido);
    const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));
    const form = h(
      "form",
      { class: "pilha", novalidate: true, onsubmit: salvar },
      raiz,
      caixaDeErro,
      h(
        "div",
        { class: "dialogo__acoes" },
        h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Cancelar"),
        h("button", { class: "botao", type: "submit" }, "Salvar materiais"),
      ),
    );
    conteudo.append(form); // ao abrir, o <dialog> leva o teclado ao primeiro campo

    async function salvar(evento) {
      evento.preventDefault();
      caixaDeErro.hidden = true;
      const { materiais, erro } = editor.ler();
      if (erro) {
        raiz.querySelector(".campo--erro input").focus(); // leva o cursor ao primeiro campo que precisa de ajuda
        return;
      }
      await tela.salvando(form, caixaDeErro, async () => {
        await esperar(banco.rpc("salvar_materiais", { p_pedido_id: pedido.id, p_materiais: materiais }));
        pedido.materiais_pedido = materiais.sort(porNome);
        comMateriaisAbertos.add(pedido.id); // ela quer ver o resultado
        gravacoes++;
        fechar();
        desenharQuadro();
        focarNoCartao(pedido.id, "materiais");
      });
    }
  });
}


// =============================================================================
// MINIMIZAR O CARTÃO (A SETINHA DO ALTO)
// =============================================================================
// A setinha esconde tudo do cartão, menos o nome, o selo e a data (isso que some é o "corpo"), e, clicando de novo, mostra tudo.
// É uma escolha só da tela: não grava nada no banco. Por isso vale na hora e o quadro nem é desenhado de novo: o corpo desliza (veja
// deslizarCorpo, em js/animacoes.js) e os cartões de baixo sobem ou descem junto. Quais pedidos estão minimizados fica em `minimizados`,
// guardado neste computador: o programa lembra quando for aberto de novo, e o cartão continua minimizado quando muda de coluna.

// Lê o que foi guardado. Sem nada guardado (ou com algo que não dá para ler), todos os cartões começam abertos.
function lerMinimizados() {
  try {
    return new Set(JSON.parse(localStorage.getItem(CHAVE_DOS_MINIMIZADOS) ?? "[]"));
  } catch {
    return new Set();
  }
}

// Marca (ou desmarca) o pedido e guarda a lista.
function marcarMinimizado(id, minimizado) {
  if (minimizado) minimizados.add(id);
  else minimizados.delete(id);
  try {
    localStorage.setItem(CHAVE_DOS_MINIMIZADOS, JSON.stringify([...minimizados]));
  } catch {
    // Sem como guardar: a escolha vale até fechar o programa.
  }
}

// O clique na setinha: troca o estado, atualiza o botão e desliza o corpo.
function alternarMinimizado(pedido, elemento) {
  const minimizar = !minimizados.has(pedido.id);
  marcarMinimizado(pedido.id, minimizar);
  const botao = elemento.querySelector('[data-acao="minimizar"]');
  botao.setAttribute("aria-expanded", String(!minimizar)); // o leitor de tela diz se está expandido ou recolhido; a seta gira pelo CSS
  botao.title = minimizar ? "Expandir o cartão" : "Minimizar o cartão";
  deslizarCorpo(elemento.querySelector(".pedido__corpo"), !minimizar);
}



// =============================================================================
// ARRASTAR O CARTÃO PARA OUTRA COLUNA
// =============================================================================
// Além de Voltar e Avançar, o cartão pode ser arrastado com o mouse e solto em qualquer coluna (pode pular etapas).
// É o arrastar-e-soltar do próprio navegador: o cartão tem `draggable` e a coluna aceita o que for solto nela.
// No Windows isto só funciona porque o tauri.conf.json tem "dragDropEnabled": false (senão o Tauri toma conta do arrasto).
// Os ouvintes ficam no #quadro, que nunca é refeito, e por isso valem para os cartões e colunas desenhados depois.

// O que viaja no arrasto é só o número do pedido, com este rótulo: arrastar um arquivo ou um texto por cima é ignorado.
const TIPO_DO_ARRASTO = "application/x-pedido";

// Durante o arrasto o navegador só deixa ler os rótulos (não o conteúdo): serve para saber que é um cartão nosso.
const ehArrastoDeCartao = (evento) => evento.dataTransfer?.types.includes(TIPO_DO_ARRASTO);

// Tira o apagado do cartão arrastado e o tracejado da coluna onde ele cairia.
function limparArrasto() {
  for (const elemento of quadro.querySelectorAll(".pedido--arrastando, .coluna--alvo")) elemento.classList.remove("pedido--arrastando", "coluna--alvo");
}

quadro.addEventListener("dragstart", (evento) => {
  const arrastado = evento.target.closest?.(".pedido");
  if (!arrastado) return;
  if (ocupados.has(arrastado.dataset.pedido)) return evento.preventDefault(); // está gravando: tem de esperar terminar
  evento.dataTransfer.setData(TIPO_DO_ARRASTO, arrastado.dataset.pedido);
  evento.dataTransfer.effectAllowed = "move";
  arrastado.classList.add("pedido--arrastando");
});

// A coluna diz "pode soltar aqui" (preventDefault) e ganha o tracejado. Vale nos DOIS eventos: o dragenter é o primeiro
// que o navegador manda ao entrar na coluna (se ele não for aceito, soltar logo ao chegar não funciona) e o dragover
// repete enquanto o cartão passa por cima dela.
function aceitarArrasto(evento) {
  const alvo = evento.target.closest?.(".coluna");
  if (!alvo || !ehArrastoDeCartao(evento)) return;
  evento.preventDefault();
  evento.dataTransfer.dropEffect = "move";
  alvo.classList.add("coluna--alvo");
}
quadro.addEventListener("dragenter", aceitarArrasto);
quadro.addEventListener("dragover", aceitarArrasto);

quadro.addEventListener("dragleave", (evento) => {
  const coluna = evento.target.closest?.(".coluna");
  // Só conta como "saiu" se foi para fora da coluna (passar de um cartão para outro dentro dela, não).
  if (coluna && !coluna.contains(evento.relatedTarget)) coluna.classList.remove("coluna--alvo");
});

quadro.addEventListener("drop", (evento) => {
  const coluna = evento.target.closest?.(".coluna");
  if (!coluna || !ehArrastoDeCartao(evento)) return;
  evento.preventDefault(); // sem isto o navegador tentaria abrir o que foi solto
  limparArrasto();
  const pedido = pedidos?.find((candidato) => candidato.id === evento.dataTransfer.getData(TIPO_DO_ARRASTO));
  const destino = ETAPAS.find((etapa) => etapa.id === coluna.dataset.etapa);
  if (pedido && destino && pedido.etapa !== destino.id) mover(pedido, destino, null); // solto na própria coluna: nada a fazer
});

quadro.addEventListener("dragend", limparArrasto); // acabou o arrasto (soltou onde não podia, ou apertou Esc)


// =============================================================================
// LIGAÇÕES E LIMPEZA
// =============================================================================

$("#botao-novo-pedido").addEventListener("click", () => novoPedido.abrir());

// Ao sair do programa: esquece tudo o que estava na tela.
// Outra tela mudou pedidos (a Vendas cancelou uma venda): o que o quadro guardou ficou velho. Ele esquece a lista e
// da próxima vez que a aba abrir mostra "Carregando…" e busca de novo, em vez de desenhar um cartão que já não vale.
export function esquecerPedidos() {
  pedidos = null;
  gravacoes++; // uma busca que ainda estava a caminho também ficou velha
}

export function resetarProducao() {
  pedidos = null;
  pedidoNovo = null;
  ocupados.clear();
  comMateriaisAbertos.clear();
  gravacoes++; // uma busca que ainda estava a caminho não pode desenhar o quadro de quem saiu
  quadro.replaceChildren();
  resumo.textContent = "";
  anuncio.textContent = "";
  novoPedido.resetar();
  tela.ir("quadro"); // volta para o quadro e descarta respostas que ainda estavam a caminho
}
