// Ficha de medidas da criança: as duas fichas de papel da mãe (rosa = menina, azul = menino).
// A própria cliente (adulta) usa a MESMA ficha, com todas as roupas e sem escolher menina/menino.
// Este arquivo faz três coisas:
//   • guarda a lista de "Tipo de roupas" (quais roupas existem e as medidas de cada uma), que fica no banco, na coluna
//     `atelie.roupas`: carregarRoupas(), esquecerRoupas(), salvarRoupa(), removerRoupa() e listaDeRoupas(). As contas com a
//     lista (lista padrão, criar, editar, esconder, juntar) estão no js/roupas.js;
//   • montarFichaDeMedidas(): o formulário com as caixinhas e os campos (cadastro da criança e da cliente);
//   • montarLeitura(): a mesma ficha só para ler ("Ver medidas" e a ficha impressa do pedido).
//
// Como as medidas ficam no banco (coluna `medidas` da criança e da cliente, em centímetros), pelos CÓDIGOS da lista:
//   { "pecas": ["vestido", "blusa", "calca", "short", "saia"],     ← caixinhas marcadas
//     "vestido": { "busto": 52.5, ... }, "blusa": { ... }, "calca_short_saia": { ... } }
// Medida em branco = a chave simplesmente não existe.
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { esperar } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { abrirCriarRoupa, abrirEditarRoupa } from "./janela-roupa.js";
import { formatarData } from "./formatos.js";
import {
  lerLista, pecasVisiveis, medidasVisiveis, gruposEmOrdem, tituloDoGrupo, aplicarRoupa, ocultarRoupa, juntarDesconhecidas,
  temForaDaTela, gruposSoDeEscondidas, temMedidasDesconhecidas, pedidosQueUsam, fraseDePedidosEmAndamento,
} from "./roupas.js";

// 52.5 vira "52,5" (vírgula, como ela escreve).
const comVirgula = (numero) => String(numero).replace(".", ",");

// Lê o que foi digitado: aceita "52,5" ou "52.5"; no máximo 1 casa decimal; de 0,1 a 300.
// Devolve o número, ou null se não servir.
function lerNumero(texto) {
  const limpo = texto.replace(",", ".");
  if (!/^\d{1,3}(\.\d)?$/.test(limpo)) return null;
  const numero = Number(limpo);
  return numero > 0 && numero <= 300 ? numero : null;
}


// =============================================================================
// A LISTA DE ROUPAS (vem do banco)
// =============================================================================

// Até carregar (e se não der para carregar) vale a lista padrão: as 5 roupas de sempre.
let lista = lerLista(null);
let carregada = false; // true depois que a lista do banco chegou (ou foi salva por aqui)
let carregando = null; // a busca em andamento: quem pedir de novo espera a mesma
let geracao = 0; // sobe ao sair do programa e ao salvar: uma busca antiga que chegue depois é descartada
const fichas = new Set(); // o "redesenhar" de cada ficha montada: a lista mudou, as fichas mudam junto

function redesenharFichas() {
  for (const desenhar of fichas) desenhar();
}

// Busca a lista no banco (uma vez por login). Nunca falha para quem chama: sem internet, a ficha continua com a lista que
// tem (a padrão) e a próxima chamada tenta de novo. Salvar uma cliente nesse meio tempo não perde medida: veja ler().
export function carregarRoupas() {
  if (carregada) return Promise.resolve();
  carregando ??= (async () => {
    const minha = geracao;
    try {
      const linha = await esperar(banco.from("atelie").select("roupas").maybeSingle());
      if (minha !== geracao) return; // ela saiu do programa (ou salvou uma roupa) enquanto a resposta vinha
      lista = lerLista(linha?.roupas);
      carregada = true;
      redesenharFichas();
    } catch (erro) {
      console.warn("Não consegui carregar os tipos de roupa (vale a lista padrão por enquanto):", erro.message);
    } finally {
      if (minha === geracao) carregando = null;
    }
  })();
  return carregando;
}

// Lê a lista do banco DE NOVO, mesmo que já tenha carregado (o outro computador pode ter mudado). Devolve true se leu.
// Quem EDITA uma roupa precisa disso: a janela de editar manda os nomes que está vendo, e com uma lista velha ou que não
// carregou ela desfaria, sem avisar, nomes que a dona mudou antes.
export async function atualizarRoupas() {
  const minha = geracao;
  try {
    const linha = await esperar(banco.from("atelie").select("roupas").maybeSingle());
    if (minha !== geracao) return false; // saiu do programa (ou salvou uma roupa) enquanto a resposta vinha
    lista = lerLista(linha?.roupas);
    carregada = true;
    redesenharFichas();
    return true;
  } catch (erro) {
    console.warn("Não consegui atualizar os tipos de roupa:", erro.message);
    return false;
  }
}

// Ao sair do programa: volta à lista padrão (a do banco é buscada de novo no próximo login).
export function esquecerRoupas() {
  geracao++;
  lista = lerLista(null);
  carregada = false;
  carregando = null;
  redesenharFichas();
}

// A lista que está valendo agora (as janelas de Criar/Editar só leem).
export function listaDeRoupas() {
  return lista;
}

// Cria ou edita uma roupa (o formato de `roupa` está no js/roupas.js, em aplicarRoupa).
// A lista é lida do banco NA HORA, a mudança é feita nessa cópia fresca e só então gravada: assim nunca se grava a lista
// padrão por cima de uma lista que não carregou, nem se desfaz o que foi mudado no outro computador. Se a leitura falhar,
// lança o erro (com a frase para a tela) e não grava nada.
// Devolve { lista } quando gravou, ou { erro, campo } quando o que foi digitado não serve (nada é gravado).
// Se `roupa.remover` esconde medidas, antes de gravar confere de novo se há pedido em andamento que usa a roupa (ou { erro, pedidos }).
export async function salvarRoupa(roupa) {
  const linha = await esperar(banco.from("atelie").select("roupas").maybeSingle());
  const doBanco = lerLista(linha?.roupas);
  const resultado = aplicarRoupa(doBanco, roupa);
  if (resultado.erro) return resultado;
  if (roupa.remover?.length) {
    const peca = doBanco.pecas.find((p) => p.id === roupa.id);
    const usam = await quemUsaRoupa(doBanco.pecas.filter((p) => p.grupo === peca.grupo).map((p) => p.id)); // qualquer roupa do grupo
    if (usam.length) return { erro: fraseDePedidosEmAndamento(usam, "medida"), pedidos: usam };
  }
  return gravarLista(resultado.lista);
}

// "Remover roupa" (esconder: nada é apagado, nem nas clientes). Lê a lista fresca, confere se há pedido em andamento que usa a
// roupa e só então grava. Devolve { lista }, ou { erro } (última roupa, já removida), ou { erro, pedidos } (trava).
export async function removerRoupa(id) {
  const linha = await esperar(banco.from("atelie").select("roupas").maybeSingle());
  const resultado = ocultarRoupa(lerLista(linha?.roupas), id);
  if (resultado.erro) return resultado;
  const usam = await quemUsaRoupa([id]);
  if (usam.length) return { erro: fraseDePedidosEmAndamento(usam, "roupa"), pedidos: usam };
  return gravarLista(resultado.lista);
}

// Os pedidos EM ANDAMENTO (ativos e fora da coluna Entregue, como no quadro da Produção) que usam alguma das roupas `idsDePecas`:
// [{ quem, produto }]. Lança o erro (com a frase para a tela) se não conseguir ler: sem conferir, não se remove nada.
export async function quemUsaRoupa(idsDePecas) {
  const pedidos = await esperar(
    banco.from("pedidos").select("produto, crianca_id, criancas(nome, medidas), maes(nome, medidas)").eq("status", "ativo").neq("etapa", "entregue"),
  );
  return pedidosQueUsam(pedidos, idsDePecas);
}

// Upsert só com a coluna `roupas`: cria a linha do ateliê se ainda não existir e não mexe no nome nem na logo (Minha conta).
async function gravarLista(nova) {
  const salvo = await esperar(banco.from("atelie").upsert({ roupas: nova }, { onConflict: "user_id" }).select("roupas").single());
  geracao++; // uma busca antiga que ainda esteja a caminho não pode trocar esta lista pela de antes
  lista = lerLista(salvo.roupas);
  carregada = true;
  carregando = null;
  redesenharFichas();
  return { lista };
}


// =============================================================================
// O FORMULÁRIO
// =============================================================================

// Monta a ficha dentro de `raiz` (uma <div> do index.html) e devolve os controles dela.
// A ficha começa escondida: ela só aparece depois de escolher a ficha (mostrarPara). `prefixo` vem no começo dos ids dos
// campos, porque a página tem duas fichas (a da criança e a da cliente) e um id não pode se repetir; `titulo` é o título dela.
// As caixinhas e os campos saem da lista de roupas e são remontados quando ela muda (redesenhar, abaixo).
export function montarFichaDeMedidas(raiz, { prefixo = "medida", titulo = "Ficha de medidas" } = {}) {
  let ficha = ""; // "menina", "menino", "adulto" ou "" (ainda não escolheu)
  let original = {}; // as medidas como vieram do banco (o último preencher): ler() devolve delas o que a lista não conhece
  let caixas = {}; // id da peça → <input> da caixinha
  let rotulosDasCaixas = {}; // id da peça → <label> (para esconder as peças que o menino não tem)
  let blocos = {}; // grupo → <fieldset>
  let legendas = {}; // grupo → <legend> (o título muda no grupo de Calça/Short/Saia)
  let campos = {}; // "grupo.chave" → <input> da medida

  // A peça existe para a ficha escolhida? E quais estão marcadas (e valem)?
  const disponivel = (peca) => !peca.so || peca.so === ficha || ficha === "adulto";
  const marcadas = () => pecasVisiveis(lista).filter((p) => disponivel(p) && caixas[p.id].checked);

  // Mostra só os blocos das peças marcadas.
  function atualizarBlocos() {
    const ids = marcadas().map((p) => p.id);
    for (const grupo of gruposEmOrdem(lista)) {
      blocos[grupo].hidden = !marcadas().some((p) => p.grupo === grupo);
      legendas[grupo].textContent = tituloDoGrupo(lista, grupo, ids);
    }
  }

  // Esconde as peças que a ficha escolhida não tem.
  function aplicarFicha() {
    for (const peca of pecasVisiveis(lista)) rotulosDasCaixas[peca.id].hidden = !disponivel(peca);
    atualizarBlocos();
  }

  const cabecalho = h("h2", {}, titulo);
  const dica = h("p", { class: "suave" }, "Em centímetros, com vírgula (ex.: 52,5). Nenhuma medida é obrigatória: preencha só o que for usar.");
  const linhaDeCaixas = h("div", { class: "opcoes" });
  // "Criar" e "Editar" roupa (as janelas estão no js/janela-roupa.js). Nascem uma vez só e voltam para a linha a cada redesenho:
  // assim o botão que abriu a janela ainda existe quando ela fecha, e o teclado volta para ele.
  const botaoCriar = h("button", { class: "botao botao--discreto botao--pequeno", type: "button", onclick: () => abrirCriarRoupa({ salvar: salvarRoupa }) }, icone("mais"), "Criar");
  const botaoEditar = h("button", { class: "botao botao--discreto botao--pequeno", type: "button", onclick: async () => abrirEditarRoupa((await atualizarRoupas()) ? lista : null, { salvar: salvarRoupa, remover: removerRoupa, quemUsa: quemUsaRoupa }) }, icone("editar"), "Editar");
  const grupoDeCaixas = h("fieldset", { class: "campo grupo" }, h("legend", { class: "campo__rotulo" }, "Tipo de roupas"), linhaDeCaixas);

  // (Re)monta as caixinhas e os blocos a partir da lista. A lista pode mudar com o formulário aberto (ela chegou do banco
  // depois, ou ela criou/editou uma roupa): o que está na tela NÃO pode se perder. Por isso, antes de remontar, guardamos o
  // estado CRU (caixinhas marcadas e o texto de cada campo, do jeito que está, mesmo errado) e o devolvemos depois. O que é
  // novo na lista (não existia na tela) vem das medidas do banco (`original`).
  function desenhar() {
    // Onde estava o cursor (campo ou caixinha da ficha) e o trecho selecionado: a lista pode chegar enquanto ela digita.
    const ativo = raiz.contains(document.activeElement) ? document.activeElement : null;
    const ondeEstava = ativo && (Object.keys(campos).find((nome) => campos[nome] === ativo) ?? Object.keys(caixas).find((id) => caixas[id] === ativo));
    const selecao = ativo && ondeEstava in campos ? [ativo.selectionStart, ativo.selectionEnd] : null;
    const conhecidas = new Set(Object.keys(caixas));
    const marcadasAntes = new Set(Object.keys(caixas).filter((id) => caixas[id].checked));
    const textos = Object.fromEntries(Object.entries(campos).map(([chave, entrada]) => [chave, entrada.value]));
    const pecasDoBanco = Array.isArray(original.pecas) ? original.pecas : [];

    caixas = {};
    rotulosDasCaixas = {};
    blocos = {};
    legendas = {};
    campos = {};

    // --- Caixinhas das peças ---
    const rotulos = pecasVisiveis(lista).map((peca) => {
      const caixa = h("input", { type: "checkbox", value: peca.id, onchange: atualizarBlocos });
      caixa.checked = conhecidas.has(peca.id) ? marcadasAntes.has(peca.id) : pecasDoBanco.includes(peca.id);
      caixas[peca.id] = caixa;
      rotulosDasCaixas[peca.id] = h("label", { class: "opcao" }, caixa, peca.nome);
      return rotulosDasCaixas[peca.id];
    });
    linhaDeCaixas.replaceChildren(...rotulos, botaoCriar, botaoEditar);

    // --- Um bloco (caixa com título) para cada grupo de medidas ---
    for (const grupo of gruposEmOrdem(lista)) {
      const grade = h(
        "div",
        { class: "ficha__campos" },
        medidasVisiveis(lista, grupo).map(([chave, rotulo]) => {
          const id = `${prefixo}-${grupo}-${chave}`; // os códigos só têm letras, números e "_": servem para o id
          // inputmode="decimal" abre o teclado de números no celular/tablet; type="text" porque ela digita vírgula.
          const entrada = h("input", {
            class: "campo__entrada", id, type: "text", inputmode: "decimal", autocomplete: "off",
            maxlength: "6", "aria-describedby": `${id}-dica`,
          });
          const nome = `${grupo}.${chave}`;
          const doBanco = original[grupo]?.[chave];
          entrada.value = nome in textos ? textos[nome] : typeof doBanco === "number" ? comVirgula(doBanco) : "";
          campos[nome] = entrada;
          return h(
            "div",
            { class: "campo" },
            h("label", { class: "campo__rotulo", for: id }, rotulo),
            entrada,
            h("p", { class: "campo__dica", id: `${id}-dica`, hidden: true }),
          );
        }),
      );
      legendas[grupo] = h("legend", {}, "");
      blocos[grupo] = h("fieldset", { class: "ficha__bloco", hidden: true }, legendas[grupo], grade);
    }

    raiz.replaceChildren(cabecalho, dica, grupoDeCaixas, ...Object.values(blocos));
    aplicarFicha();

    // O cursor volta para o mesmo lugar (o campo novo que ficou no lugar do antigo), com o mesmo trecho selecionado.
    const voltar = ondeEstava ? campos[ondeEstava] ?? caixas[ondeEstava] : ativo?.isConnected ? ativo : null;
    if (voltar && !voltar.closest("[hidden]")) {
      voltar.focus();
      if (selecao) voltar.setSelectionRange(...selecao);
    }
  }

  desenhar();
  fichas.add(desenhar);
  raiz.hidden = true;

  // --- Enter nas medidas ---
  // O Enter vai para a PRÓXIMA medida à vista (Busto → Cintura → Circ braço → ...), passando de um bloco para o
  // seguinte (Vestido → Blusa → Calça/Short/Saia: só os que estão marcados). Na ÚLTIMA medida da última peça
  // marcada, o Enter salva o cadastro (da criança ou da cliente), que é o que ele fazia em qualquer campo. Fora das
  // medidas (nome, telefone, anotações) nada muda.
  raiz.addEventListener("keydown", (evento) => {
    const entrada = evento.target;
    if (evento.key !== "Enter" || !entrada.matches(".ficha__campos input")) return;
    evento.preventDefault(); // sem isto o navegador salvaria o formulário já no primeiro Enter
    if (evento.repeat) return; // tecla segurada: um Enter por vez, senão ela atravessaria a ficha e salvaria sozinha
    const medidas = [...raiz.querySelectorAll(".ficha__bloco:not([hidden]) .campo__entrada")]; // na ordem da tela
    const proxima = medidas[medidas.indexOf(entrada) + 1];
    if (proxima) {
      proxima.focus();
      proxima.select(); // como no Tab: o que já estava escrito fica selecionado e é trocado ao digitar
    } else {
      entrada.form.requestSubmit(); // era a última: salva (dispara o mesmo "submit" do botão Salvar)
    }
  });

  return {
    // Escolhe a ficha ("menina", "menino", "adulto" ou "") e mostra só o que vale para ela.
    mostrarPara(nova) {
      ficha = nova;
      raiz.hidden = !ficha;
      aplicarFicha();
    },

    // Deixa a ficha em branco (sem caixinhas marcadas, sem medidas e sem avisos de erro).
    limpar() {
      original = {};
      for (const caixa of Object.values(caixas)) caixa.checked = false;
      for (const entrada of Object.values(campos)) {
        entrada.value = "";
        marcarCampo(entrada, false);
      }
      atualizarBlocos();
    },

    // Põe nos campos as medidas que vieram do banco (o objeto `medidas` da criança ou da cliente).
    preencher(medidas) {
      this.limpar();
      original = medidas && typeof medidas === "object" ? medidas : {};
      const pecas = Array.isArray(original.pecas) ? original.pecas : [];
      for (const id of pecas) if (caixas[id]) caixas[id].checked = true;
      for (const [nome, entrada] of Object.entries(campos)) {
        const [grupo, chave] = nome.split(".");
        const valor = original[grupo]?.[chave];
        if (typeof valor === "number") entrada.value = comVirgula(valor);
      }
      atualizarBlocos();
    },

    // Confere os campos e monta o objeto `medidas` para o banco. Só entram os blocos à vista.
    // Devolve { medidas, erro }; com erro, os campos ruins ficam marcados com a frase.
    // No fim, o que veio do banco e a lista desta tela não conhece (roupa ou medida criada no outro computador, ou a lista
    // que não carregou) é devolvido como estava: salvar nunca apaga o que a tela não mostrou (js/roupas.js, juntarDesconhecidas).
    ler() {
      const medidas = {};
      const aVista = new Set();
      let erro = false;
      for (const grupo of gruposEmOrdem(lista)) {
        if (blocos[grupo].hidden) continue; // bloco escondido não vai para o banco
        aVista.add(grupo);
        const valores = {};
        for (const [chave, rotulo] of medidasVisiveis(lista, grupo)) {
          const entrada = campos[`${grupo}.${chave}`];
          const texto = entrada.value.trim();
          marcarCampo(entrada, false);
          if (!texto) continue; // em branco: a medida simplesmente não existe
          const numero = lerNumero(texto);
          if (numero === null) {
            marcarCampo(entrada, true, `${rotulo}: use números, com no máximo 1 casa depois da vírgula (ex.: 52,5).`);
            erro = true;
          } else {
            valores[chave] = numero;
          }
        }
        if (Object.keys(valores).length) medidas[grupo] = valores;
      }
      // Caixinha marcada sem nenhuma medida não guarda nada: quem tira essas peças é o juntarDesconhecidas (que também sabe das
      // medidas que esta tela não conhece e que mantêm a caixinha marcada).
      const pecas = marcadas().map((p) => p.id);
      const lidas = pecas.length ? { pecas, ...medidas } : {};
      return { medidas: juntarDesconhecidas(original, lidas, lista, aVista), erro };
    },

    // Títulos dos blocos que estão ESCONDIDOS (caixinha desmarcada ou peça que a ficha não tem) mas
    // ainda têm algo digitado. Quem salva usa isto para avisar antes de apagar essas medidas.
    // Conta também o que veio do banco e não aparece em campo nenhum (medida que a lista desta tela não conhece, ou que foi
    // removida/escondida): desmarcar a caixinha apaga isso junto, então o aviso tem de aparecer.
    blocosEscondidosComDados() {
      const temTexto = (grupo) => medidasVisiveis(lista, grupo).some(([chave]) => campos[`${grupo}.${chave}`].value.trim());
      const guardados = gruposSoDeEscondidas(original, lista); // o salvar não apaga estes (só roupa escondida os usa): sem aviso
      return gruposEmOrdem(lista)
        .filter((grupo) => blocos[grupo].hidden && !guardados.has(grupo) && (temTexto(grupo) || temForaDaTela(original, lista, grupo)))
        .map((grupo) => tituloDoGrupo(lista, grupo, []));
    },
  };
}


// =============================================================================
// A LEITURA ("Ver medidas")
// =============================================================================

// Monta a ficha só para ler, a partir da criança ou da cliente como veio do banco ({ medidas, medidas_em, anotacoes }).
// Mostra só o que foi preenchido. Usada pelo "Ver medidas" (Clientes e Produção) e pela ficha impressa do pedido.
export function montarLeitura({ medidas, medidas_em, anotacoes }) {
  const m = medidas ?? {};
  const ids = Array.isArray(m.pecas) ? m.pecas : [];

  const secoes = [];
  const soDeEscondidas = gruposSoDeEscondidas(m, lista); // só roupa escondida usa estas medidas: não aparecem
  for (const grupo of gruposEmOrdem(lista)) {
    if (soDeEscondidas.has(grupo)) continue;
    const preenchidos = medidasVisiveis(lista, grupo).filter(([chave]) => typeof m[grupo]?.[chave] === "number");
    if (!preenchidos.length) continue;
    secoes.push(
      h(
        "section",
        {},
        h("h4", {}, tituloDoGrupo(lista, grupo, ids)),
        h(
          "dl",
          { class: "leitura__medidas" },
          preenchidos.map(([chave, rotulo]) =>
            h("div", {}, h("dt", {}, rotulo), h("dd", {}, `${comVirgula(m[grupo][chave])} cm`)),
          ),
        ),
      ),
    );
  }
  // Medidas de uma roupa que esta tela não conhece (criada em outro computador, ou a lista que não carregou): em vez de mostrar
  // menos sem avisar (ou "Ainda sem medidas"), avisa.
  if (temMedidasDesconhecidas(m, lista)) {
    secoes.push(h("p", { class: "mensagem mensagem--aviso" }, icone("alerta"), h("span", {}, "Há medidas de uma roupa que este computador ainda não conhece. Feche e abra o programa para ver tudo.")));
  }
  if (anotacoes) secoes.push(h("section", {}, h("h4", {}, "Anotações"), h("p", { class: "leitura__nota" }, anotacoes)));

  // Sem nada preenchido, uma frase no lugar. A data só aparece quando há o que ela datar.
  if (!secoes.length) return h("p", { class: "suave" }, "Ainda sem medidas nem anotações.");
  return h(
    "div",
    { class: "leitura pilha" },
    medidas_em ? h("p", { class: "suave" }, `Medidas de ${formatarData(medidas_em)}`) : null,
    secoes,
  );
}
