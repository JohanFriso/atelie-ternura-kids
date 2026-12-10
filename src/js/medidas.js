// Ficha de medidas da criança: as duas fichas de papel da mãe (rosa = menina, azul = menino).
// A própria cliente (adulta) usa a MESMA ficha, com as cinco peças e sem escolher menina/menino.
// Este arquivo faz duas coisas, e a tela de Pedidos (Etapa 7) vai usar a segunda:
//   • montarFichaDeMedidas(): o formulário com as caixinhas e os campos (cadastro da criança e da cliente);
//   • montarLeitura(): a mesma ficha só para ler ("Ver medidas").
//
// Como as medidas ficam no banco (coluna `medidas`, em centímetros), com os nomes do papel:
//   { "pecas": ["vestido", "blusa", "calca", "short", "saia"],     ← caixinhas marcadas
//     "vestido": { "busto": 52.5, ... }, "blusa": { ... }, "calca_short_saia": { ... } }
// Medida em branco = a chave simplesmente não existe.
import { h } from "./dom.js";
import { marcarCampo } from "./formulario.js";
import { formatarData } from "./formatos.js";

// Os blocos de medidas, cada campo como [chave no banco, nome que aparece na tela].
// Os nomes são os do papel: "Tm" é tamanho e "Circ" é circunferência.
const BLOCOS = {
  vestido: {
    titulo: "Vestido",
    campos: [
      ["busto", "Busto"], ["cintura", "Cintura"], ["circ_braco", "Circ braço"], ["tm_manga", "Tm manga"],
      ["corpinho", "Corpinho"], ["costas", "Costas"], ["tm_saia", "Tm saia"], ["quadril", "Quadril"],
      ["circ_pescoco", "Circ pescoço"], ["punho", "Punho"],
    ],
  },
  blusa: {
    titulo: "Blusa",
    campos: [
      ["busto", "Busto"], ["cintura", "Cintura"], ["circ_braco", "Circ braço"], ["circ_pescoco", "Circ pescoço"],
      ["tm_manga", "Tm manga"], ["tm_blusa", "Tm blusa"], ["costas", "Costas"], ["manga_longa", "Manga longa"],
      ["punho", "Punho"],
    ],
  },
  // Calça, Short e Saia usam as MESMAS seis medidas: um bloco só, como no papel.
  calca_short_saia: {
    titulo: "Calça / Short / Saia",
    campos: [
      ["cintura", "Cintura"], ["quadril", "Quadril"], ["comprimento", "Comprimento"],
      ["circ_coxa", "Circ coxa"], ["gancho_costa", "Gancho costa"], ["gancho_frente", "Gancho frente"],
    ],
  },
};

// As caixinhas: cada peça aponta para o bloco onde ficam as medidas dela.
// `so` = a peça só existe nessa ficha (o menino não tem Vestido nem Saia). A ficha "adulto" tem todas as peças.
const PECAS = [
  { id: "vestido", rotulo: "Vestido", bloco: "vestido", so: "menina" },
  { id: "blusa", rotulo: "Blusa", bloco: "blusa" },
  { id: "calca", rotulo: "Calça", bloco: "calca_short_saia" },
  { id: "short", rotulo: "Short", bloco: "calca_short_saia" },
  { id: "saia", rotulo: "Saia", bloco: "calca_short_saia", so: "menina" },
];

// Título de um bloco. O bloco de Calça/Short/Saia mostra só as peças que estão marcadas
// (ex.: "Calça / Short"); sem nenhuma marcada, mostra o título completo.
function tituloDoBloco(nome, idsMarcados) {
  if (nome !== "calca_short_saia") return BLOCOS[nome].titulo;
  const nomes = PECAS.filter((p) => p.bloco === nome && idsMarcados.includes(p.id)).map((p) => p.rotulo);
  return nomes.length ? nomes.join(" / ") : BLOCOS[nome].titulo;
}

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
// O FORMULÁRIO
// =============================================================================

// Monta a ficha dentro de `raiz` (uma <div> do index.html) e devolve os controles dela.
// A ficha começa escondida: ela só aparece depois de escolher a ficha (mostrarPara). `prefixo` vem no começo dos ids dos
// campos, porque a página tem duas fichas (a da criança e a da cliente) e um id não pode se repetir; `titulo` é o título dela.
export function montarFichaDeMedidas(raiz, { prefixo = "medida", titulo = "Ficha de medidas" } = {}) {
  let ficha = ""; // "menina", "menino", "adulto" ou "" (ainda não escolheu)
  const caixas = {}; // id da peça → <input> da caixinha
  const rotulosDasCaixas = {}; // id da peça → <label> (para esconder as peças que o menino não tem)
  const blocos = {}; // nome do bloco → <fieldset>
  const legendas = {}; // nome do bloco → <legend> (o título muda no bloco de Calça/Short/Saia)
  const campos = {}; // "bloco.chave" → <input> da medida

  // A peça existe para a ficha escolhida? E quais estão marcadas (e valem)?
  const disponivel = (peca) => !peca.so || peca.so === ficha || ficha === "adulto";
  const marcadas = () => PECAS.filter((p) => disponivel(p) && caixas[p.id].checked);

  // Mostra só os blocos das peças marcadas.
  function atualizarBlocos() {
    const ids = marcadas().map((p) => p.id);
    for (const nome of Object.keys(BLOCOS)) {
      blocos[nome].hidden = !marcadas().some((p) => p.bloco === nome);
      legendas[nome].textContent = tituloDoBloco(nome, ids);
    }
  }

  // --- Caixinhas das peças ---
  const linhaDeCaixas = h(
    "div",
    { class: "opcoes" },
    PECAS.map((peca) => {
      const caixa = h("input", { type: "checkbox", value: peca.id, onchange: atualizarBlocos });
      caixas[peca.id] = caixa;
      rotulosDasCaixas[peca.id] = h("label", { class: "opcao" }, caixa, peca.rotulo);
      return rotulosDasCaixas[peca.id];
    }),
  );

  // --- Um bloco (caixa com título) para cada grupo de medidas ---
  for (const [nome, bloco] of Object.entries(BLOCOS)) {
    const grade = h(
      "div",
      { class: "ficha__campos" },
      bloco.campos.map(([chave, rotulo]) => {
        const id = `${prefixo}-${nome}-${chave}`;
        // inputmode="decimal" abre o teclado de números no celular/tablet; type="text" porque ela digita vírgula.
        const entrada = h("input", {
          class: "campo__entrada", id, type: "text", inputmode: "decimal", autocomplete: "off",
          maxlength: "6", "aria-describedby": `${id}-dica`,
        });
        campos[`${nome}.${chave}`] = entrada;
        return h(
          "div",
          { class: "campo" },
          h("label", { class: "campo__rotulo", for: id }, rotulo),
          entrada,
          h("p", { class: "campo__dica", id: `${id}-dica`, hidden: true }),
        );
      }),
    );
    legendas[nome] = h("legend", {}, bloco.titulo);
    blocos[nome] = h("fieldset", { class: "ficha__bloco", hidden: true }, legendas[nome], grade);
  }

  raiz.replaceChildren(
    h("h2", {}, titulo),
    h("p", { class: "suave" }, "Em centímetros, com vírgula (ex.: 52,5). Nenhuma medida é obrigatória: preencha só o que for usar."),
    h("fieldset", { class: "campo grupo" }, h("legend", { class: "campo__rotulo" }, "Quais peças?"), linhaDeCaixas),
    ...Object.values(blocos),
  );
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
      for (const peca of PECAS) rotulosDasCaixas[peca.id].hidden = !disponivel(peca);
      atualizarBlocos();
    },

    // Deixa a ficha em branco (sem caixinhas marcadas, sem medidas e sem avisos de erro).
    limpar() {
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
      const pecas = Array.isArray(medidas?.pecas) ? medidas.pecas : [];
      for (const id of pecas) if (caixas[id]) caixas[id].checked = true;
      for (const [nome, bloco] of Object.entries(BLOCOS)) {
        for (const [chave] of bloco.campos) {
          const valor = medidas?.[nome]?.[chave];
          if (typeof valor === "number") campos[`${nome}.${chave}`].value = comVirgula(valor);
        }
      }
      atualizarBlocos();
    },

    // Confere os campos e monta o objeto `medidas` para o banco. Só entram os blocos à vista.
    // Devolve { medidas, erro }; com erro, os campos ruins ficam marcados com a frase.
    ler() {
      const medidas = {};
      let erro = false;
      for (const [nome, bloco] of Object.entries(BLOCOS)) {
        if (blocos[nome].hidden) continue; // bloco escondido não vai para o banco
        const valores = {};
        for (const [chave, rotulo] of bloco.campos) {
          const entrada = campos[`${nome}.${chave}`];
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
        if (Object.keys(valores).length) medidas[nome] = valores;
      }
      // Caixinha marcada sem nenhuma medida não guarda nada: só entram as peças que têm medidas.
      const pecas = marcadas().filter((p) => medidas[p.bloco]).map((p) => p.id);
      return { medidas: pecas.length ? { pecas, ...medidas } : {}, erro };
    },

    // Nomes dos blocos que estão ESCONDIDOS (caixinha desmarcada ou peça que a ficha não tem) mas
    // ainda têm algo digitado. Quem salva usa isto para avisar antes de apagar essas medidas.
    blocosEscondidosComDados() {
      return Object.entries(BLOCOS)
        .filter(([nome, bloco]) => blocos[nome].hidden && bloco.campos.some(([chave]) => campos[`${nome}.${chave}`].value.trim()))
        .map(([, bloco]) => bloco.titulo);
    },
  };
}


// =============================================================================
// A LEITURA ("Ver medidas")
// =============================================================================

// Monta a ficha só para ler, a partir da criança ou da cliente como veio do banco ({ medidas, medidas_em, anotacoes }).
// Mostra só o que foi preenchido. Reaproveitada pelo "Ver medidas" da tela de Pedidos.
export function montarLeitura({ medidas, medidas_em, anotacoes }) {
  const m = medidas ?? {};
  const ids = Array.isArray(m.pecas) ? m.pecas : [];

  const secoes = [];
  for (const [nome, bloco] of Object.entries(BLOCOS)) {
    const preenchidos = bloco.campos.filter(([chave]) => typeof m[nome]?.[chave] === "number");
    if (!preenchidos.length) continue;
    secoes.push(
      h(
        "section",
        {},
        h("h4", {}, tituloDoBloco(nome, ids)),
        h(
          "dl",
          { class: "leitura__medidas" },
          preenchidos.map(([chave, rotulo]) =>
            h("div", {}, h("dt", {}, rotulo), h("dd", {}, `${comVirgula(m[nome][chave])} cm`)),
          ),
        ),
      ),
    );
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
