// As janelas de "Tipo de roupas": CRIAR uma roupa nova e EDITAR uma que já existe (as 5 de sempre ou as que ela criou).
// Dá também para REMOVER uma roupa inteira ("Remover roupa") ou uma medida (o ✕), sempre com tela de confirmação. Remover aqui é
// só esconder: nada é apagado do banco, nem as medidas que as clientes já tinham. E não remove se há pedido em andamento
// que usa a roupa (a tela mostra quais são).
// Quem abre essas janelas é a ficha de medidas (js/medidas.js), que passa de fora as ações (salvar, remover, quemUsa) e a
// lista atual: aqui só se monta a tela e se confere o que foi digitado; as contas e a gravação estão em js/roupas.js e js/medidas.js.
import { h, icone } from "./dom.js";
import { marcarCampo } from "./formulario.js";
import { abrirJanela } from "./janela.js";
import { confirmar } from "./dialogo.js";
import { pecasVisiveis, medidasVisiveis, fraseDePedidosEmAndamento } from "./roupas.js";

const MAXIMO_DO_NOME = 40; // o mesmo limite do js/roupas.js (LIMITE_DO_NOME); a conferência de verdade é lá

// Abre a janela "Nova roupa". `acoes.salvar(roupa)` é o salvarRoupa de js/medidas.js: devolve { lista } ou { erro, campo }.
export function abrirCriarRoupa(acoes) {
  abrirJanela("Nova roupa", (conteudo, fechar) => {
    conteudo.append(montarFormulario({ acoes, fechar, roupa: null }));
  });
}

// Abre a janela "Editar roupa": primeiro "Qual roupa?" (um botão por roupa, na ordem da lista) e, ao escolher, a MESMA janela
// vira o formulário já preenchido. `lista` é a lista de roupas LIDA AGORA do banco; null = não deu para ler (sem internet): a
// janela só avisa, porque editar em cima de uma lista velha desfaria nomes que ela mudou antes.
// `acoes` = { salvar, remover, quemUsa } (js/medidas.js): quemUsa(ids) diz quais pedidos em andamento usam essas roupas.
export function abrirEditarRoupa(lista, acoes) {
  abrirJanela("Editar roupa", (conteudo, fechar) => {
    if (lista === null) {
      conteudo.append(
        h("p", { class: "mensagem mensagem--erro", role: "alert" }, icone("alerta"), h("span", {}, "Não consegui ler a lista de roupas agora. Confira a internet e tente de novo.")),
        h("div", { class: "dialogo__acoes" }, h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Fechar")),
      );
      return;
    }

    function mostrarEscolha() {
      conteudo.replaceChildren(
        h("p", { class: "campo__rotulo" }, "Qual roupa?"),
        h(
          "div",
          { class: "opcoes" },
          pecasVisiveis(lista).map((peca) => h("button", { class: "botao botao--contorno", type: "button", onclick: () => escolher(peca) }, peca.nome)),
        ),
        h("div", { class: "dialogo__acoes" }, h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Cancelar")),
      );
    }

    function escolher(peca) {
      conteudo.replaceChildren(montarFormulario({ acoes, fechar, roupa: peca, lista }));
      conteudo.querySelector("input").focus(); // o primeiro campo é o nome da roupa
    }

    mostrarEscolha();
  });
}

// "Short e Saia" / "três": o aviso das roupas que dividem as mesmas medidas (Calça, Short e Saia).
const NUMEROS = { 2: "duas", 3: "três", 4: "quatro" };
function avisoDoGrupo(lista, peca) {
  const outras = pecasVisiveis(lista).filter((p) => p.grupo === peca.grupo && p.id !== peca.id).map((p) => p.nome);
  if (!outras.length) return null;
  const total = outras.length + 1;
  return `Estas medidas também valem para ${new Intl.ListFormat("pt-BR").format(outras)}: mudar aqui muda nas ${NUMEROS[total] ?? total}.`;
}

// O formulário (o mesmo para criar e para editar). `roupa` é null para criar, ou a peça da lista para editar.
function montarFormulario({ acoes, fechar, roupa, lista }) {
  const editando = roupa !== null;
  const linhas = []; // cada linha de medida: { chave (código, ou null se é nova), nomeAntes, entrada, caixa, tirar }
  const removidas = []; // os códigos das medidas que já existiam e ela removeu (vale quando clicar em Salvar)

  const entradaDoNome = h("input", { class: "campo__entrada", id: "roupa-nome", type: "text", maxlength: String(MAXIMO_DO_NOME), autocomplete: "off", placeholder: "Ex.: Macacão" });
  entradaDoNome.value = editando ? roupa.nome : "";
  const campoDoNome = h(
    "div",
    { class: "campo" },
    h("label", { class: "campo__rotulo", for: "roupa-nome" }, "Nome da roupa"),
    entradaDoNome,
    h("p", { class: "campo__dica", hidden: true }),
  );

  const listaDeLinhas = h("div", { class: "roupa-medidas" });

  // O leitor de tela lê "Medida 1", "Medida 2"...; a numeração muda quando uma linha sai.
  function numerar() {
    linhas.forEach((linha, i) => {
      linha.entrada.setAttribute("aria-label", `Medida ${i + 1}`);
      linha.tirar?.setAttribute("aria-label", `Tirar a medida ${i + 1}`);
    });
  }

  // Uma linha de medida. A que já existe (`chave`) também tem o ✕: pede confirmação e confere os pedidos em andamento.
  function novaLinha(nome = "", chave = null) {
    const entrada = h("input", { class: "campo__entrada", type: "text", maxlength: String(MAXIMO_DO_NOME), autocomplete: "off", placeholder: "Ex.: Largura" });
    entrada.value = nome;
    const linha = { chave, nomeAntes: nome, entrada };
    const campo = h("div", { class: "campo" }, entrada, h("p", { class: "campo__dica", hidden: true }));
    linha.caixa = h("div", { class: "roupa-medida" }, campo);
    linha.tirar = h("button", { class: "botao botao--discreto botao--pequeno botao--icone", type: "button", title: chave === null ? "Tirar esta medida" : "Remover esta medida", onclick: () => (chave === null ? tirar(linha) : removerMedida(linha)) }, icone("cancelar"));
    linha.caixa.append(linha.tirar);
    linhas.push(linha);
    listaDeLinhas.append(linha.caixa);
    numerar();
    return linha;
  }

  function tirar(linha) {
    const posicao = linhas.indexOf(linha);
    linhas.splice(posicao, 1);
    linha.caixa.remove();
    numerar();
    // O botão apertado saiu da tela: o teclado vai para a linha que ocupou o lugar (ou para "Adicionar medida").
    const vizinha = linhas[posicao] ?? linhas.at(-1);
    (vizinha?.entrada ?? botaoAdicionar).focus();
  }

  const botaoAdicionar = h(
    "button",
    { class: "botao botao--contorno botao--pequeno", type: "button", onclick: () => novaLinha().entrada.focus() },
    icone("mais"),
    "Adicionar medida",
  );

  if (editando) for (const [chave, nome] of medidasVisiveis(lista, roupa.grupo)) novaLinha(nome, chave);
  else novaLinha(); // criar: começa com uma linha vazia

  const aviso = editando ? avisoDoGrupo(lista, roupa) : null;
  const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));
  const botaoSalvar = h("button", { class: "botao", type: "submit" }, "Salvar");
  const botaoRemover = editando
    ? h("button", { class: "botao botao--perigo botao--afastado", type: "button", onclick: removerEstaRoupa }, icone("excluir"), "Remover roupa")
    : null;

  const form = h(
    "form",
    { class: "pilha", novalidate: true, onsubmit: enviar },
    campoDoNome,
    h(
      "fieldset",
      { class: "grupo pilha" },
      h("legend", { class: "campo__rotulo" }, "Medidas"),
      aviso ? h("p", { class: "mensagem mensagem--aviso" }, icone("alerta"), h("span", {}, aviso)) : null,
      listaDeLinhas,
      h("div", {}, botaoAdicionar),
      h("p", { class: "suave" }, "Em centímetros, como as outras medidas."),
    ),
    caixaDeErro,
    h("div", { class: "dialogo__acoes" }, botaoRemover, h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Voltar"), botaoSalvar),
  );

  // Marca o campo que o erro aponta (`campo` é "nome" ou a posição da linha) e leva o cursor até ele.
  // Erro sem campo (ou de uma linha que já não existe, ex.: tirou todas): vai para a caixa de erro.
  function mostrarErro({ erro, campo }) {
    const entrada = campo === "nome" ? entradaDoNome : linhas[campo]?.entrada;
    if (!entrada) {
      caixaDeErro.querySelector("span").textContent = erro;
      caixaDeErro.hidden = false;
      return;
    }
    marcarCampo(entrada, true, erro);
    entrada.focus();
  }

  // Desativa tudo enquanto espera (ninguém clica duas vezes) e não deixa o Esc fechar a janela no meio da gravação,
  // senão um erro que viesse depois não teria onde aparecer.
  const dialogo = () => form.closest("dialog");
  const naoFechar = (evento) => evento.preventDefault();
  function travar(sim) {
    for (const elemento of form.elements) elemento.disabled = sim;
    if (sim) dialogo()?.addEventListener("cancel", naoFechar);
    else dialogo()?.removeEventListener("cancel", naoFechar);
  }
  function esperando(sim) {
    travar(sim);
    botaoSalvar.textContent = sim ? "Salvando…" : "Salvar";
  }

  function avisar(frase) {
    caixaDeErro.querySelector("span").textContent = frase;
    caixaDeErro.hidden = false;
  }

  // Confere os pedidos em andamento (com a janela travada). Devolve a frase que impede, ou null se pode seguir.
  async function impedimento(ids, oQue, botao) {
    travar(true);
    try {
      const usam = await acoes.quemUsa(ids);
      return usam.length ? fraseDePedidosEmAndamento(usam, oQue) : null;
    } catch (erro) {
      return erro.message; // sem internet: sem conferir, não remove
    } finally {
      travar(false); // reativa antes de devolver o foco (um botão desativado não aceita o foco) e antes de abrir a confirmação
      botao.focus();
    }
  }

  // O ✕ de uma medida que já existia: confere os pedidos, pede confirmação e então tira a linha (a gravação é no Salvar).
  async function removerMedida(linha) {
    caixaDeErro.hidden = true;
    if (linhas.length === 1) return avisar("Uma roupa precisa de pelo menos uma medida.");
    const doGrupo = pecasVisiveis(lista).filter((p) => p.grupo === roupa.grupo);
    const frase = await impedimento(lista.pecas.filter((p) => p.grupo === roupa.grupo).map((p) => p.id), "medida", linha.tirar); // também as escondidas do grupo
    if (frase) return avisar(frase);
    const roupas = new Intl.ListFormat("pt-BR").format(doGrupo.map((p) => p.nome));
    const certeza = await confirmar({
      titulo: `Remover a medida ${linha.nomeAntes}?`,
      texto: `Ela deixa de aparecer na ficha de medidas de ${roupas}. O que já foi guardado nas clientes continua guardado, só não aparece. A mudança vale quando você clicar em Salvar.`,
      rotulo: "Sim, remover",
    });
    if (!certeza) return;
    removidas.push(linha.chave);
    tirar(linha);
  }

  // O botão "Remover roupa": confere (última roupa, pedidos em andamento), pede confirmação e esconde a roupa.
  async function removerEstaRoupa() {
    caixaDeErro.hidden = true;
    if (pecasVisiveis(lista).length === 1) return avisar("Não dá para remover a última roupa.");
    const frase = await impedimento([roupa.id], "roupa", botaoRemover);
    if (frase) return avisar(frase);
    const divide = pecasVisiveis(lista).filter((p) => p.grupo === roupa.grupo && p.id !== roupa.id).map((p) => p.nome);
    const certeza = await confirmar({
      titulo: `Remover a roupa ${roupa.nome}?`,
      texto: `Ela some da ficha de medidas e das caixinhas, para todas as clientes. ${divide.length ? `As medidas dela continuam valendo para ${new Intl.ListFormat("pt-BR").format(divide)}. ` : ""}O que já foi guardado nas clientes continua guardado, só não aparece. Para trazer a roupa de volta, peça ao Johan.`,
      rotulo: "Sim, remover",
    });
    if (!certeza) return;
    travar(true);
    let resultado;
    try {
      resultado = await acoes.remover(roupa.id);
    } catch (erro) {
      resultado = { erro: erro.message }; // sem internet, por exemplo: nada foi gravado
    }
    travar(false);
    if (resultado.erro) {
      botaoRemover.focus();
      return avisar(resultado.erro);
    }
    fechar();
  }

  async function enviar(evento) {
    evento.preventDefault();
    caixaDeErro.hidden = true;
    marcarCampo(entradaDoNome, false);
    for (const linha of linhas) marcarCampo(linha.entrada, false);

    esperando(true);
    let resultado;
    try {
      resultado = await acoes.salvar({
        id: editando ? roupa.id : null,
        nome: entradaDoNome.value,
        medidas: linhas.map((linha) => ({ chave: linha.chave, nome: linha.entrada.value })),
        remover: removidas,
      });
    } catch (erro) {
      esperando(false); // primeiro reativa (um botão desativado não aceita o foco)
      avisar(erro.message); // sem internet, por exemplo: nada foi gravado
      botaoSalvar.focus();
      return;
    }
    esperando(false);
    if (resultado.erro) return mostrarErro(resultado);
    fechar();
  }

  return form;
}
