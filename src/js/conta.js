// Tela Minha conta (Etapa 8): a identidade do ateliê — nome, Instagram e logo (com zoom e posição).
// O e-mail e o botão Sair (Etapa 5) continuam no js/main.js.
//
// Onde cada coisa fica:
//   • nome, Instagram e o ajuste da logo (zoom, x, y): tabela "atelie", uma linha por conta;
//   • a imagem da logo: armazenamento de arquivos (Storage), bucket PRIVADO "logos", no arquivo
//     "<id da conta>/logo-<instante>.<png|jpg|webp>". Na tabela fica só o caminho (logo_caminho).
//     Como o bucket é privado, a imagem é baixada com o login e mostrada por um endereço "blob:"
//     (a CSP do tauri.conf.json já permite img-src blob:).
//
// O AJUSTE DA LOGO (o recibo, a ficha e o relatório, em js/impressao.js, repetem isto igualzinho; senão não batem com a prévia):
//   quadro QUADRADO, imagem inteira dentro dele (object-fit: contain) e
//   transform: translate(x%, y%) scale(zoom)
//   com x e y em % do quadro (positivo = para a direita / para baixo), zoom de 1 a 4, x e y de -150 a 150,
//   todos com 2 casas decimais (como o banco guarda). A regra de estilo está em styles.css (.logo-quadro);
//   aqui só se escrevem os três números no quadro.
import { banco } from "./banco.js";
import { ErroDeDados, esperar } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { COLUNAS_DO_ATELIE as COLUNAS, LOGO_DO_PROGRAMA } from "./identidade.js"; // os mesmos nomes que o recibo, a ficha e o relatório usam para ler a identidade
import { criarTela } from "./tela.js";

// ---------- Peças da página (procuradas uma vez só) ----------
const $ = (seletor) => document.querySelector(seletor);

// O aviso no topo ("salvo", erro de carregamento) e o "modo salvando" do formulário: js/tela.js.
const tela = criarTela("conta", "conta");

const formAtelie = $("#form-atelie");
const campoNome = $("#campo-atelie-nome");
const campoInstagram = $("#campo-atelie-instagram");
const quadro = $("#logo-quadro");
const imagem = $("#logo-imagem");
const textoDoQuadro = $("#logo-texto");
const textoOrigem = $("#logo-origem");
const botaoEscolher = $("#botao-logo-escolher");
const botaoCentralizar = $("#botao-logo-centralizar");
const campoZoom = $("#logo-zoom");
const textoZoom = $("#logo-zoom-valor");
const campoArquivo = $("#logo-arquivo");
const caixaErro = $("#form-atelie-erro");
const botaoSalvar = formAtelie.querySelector('button[type="submit"]');

// ---------- Regras ----------
// (COLUNAS e LOGO_DO_PROGRAMA vêm do js/identidade.js, lá em cima.)
const PADRAO = { nome: "", instagram: "", logo_caminho: null, logo_zoom: 1, logo_x: 0, logo_y: 0 }; // conta que ainda não salvou nada
const EXTENSAO = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }; // os mesmos tipos que o bucket aceita
const TAMANHO_MAXIMO = 2 * 1024 * 1024; // 2 MB, o mesmo limite do bucket
// ponytail: imagem acima de 2 MB é recusada com um aviso, o programa não a reduz sozinho; se isso incomodar, reduzir num <canvas> antes de enviar.
const ZOOM_MINIMO = 1;
const ZOOM_MAXIMO = 4;
// % do quadro, para cada lado. Com o zoom no máximo a imagem precisa andar (zoom − 1) / 2 do quadro (150%) para a
// borda dela chegar à borda do quadro; mais que isso só mostraria fundo vazio.
const POSICAO_MAXIMA = ((ZOOM_MAXIMO - 1) / 2) * 100;
const PASSO_DA_SETA = 2; // % do quadro por toque de seta do teclado

// ---------- O que a tela sabe no momento ----------
let atelie = null; // a linha como está salva no banco (ou PADRAO, se ainda não há nada salvo); null = ainda não carregou
let ajuste = { zoom: 1, x: 0, y: 0 }; // o que está no quadro agora (pode ainda não estar salvo)
let imagemNova = null; // o arquivo que ela escolheu e que ainda não foi enviado; null = nenhum
let enderecoDaImagem = null; // endereço "blob:" da imagem no quadro, guardado para ser liberado quando sair de lá
let carga = 0; // sobe a cada carregamento: uma resposta atrasada de uma carga antiga é descartada


// =============================================================================
// AJUDANTES
// =============================================================================

const arredondar = (numero) => Math.round(numero * 100) / 100;
const limitar = (numero, minimo, maximo) => Math.min(maximo, Math.max(minimo, numero));

// Enquanto o formulário carrega ou salva, ninguém mexe no quadro.
const ocupado = () => botaoSalvar.disabled;

// Liga/desliga todos os campos e botões (usado só enquanto carrega; o "modo salvando" é do tela.js).
function bloquear(sim) {
  for (const elemento of formAtelie.elements) elemento.disabled = sim;
}

function limparErros() {
  marcarCampo(campoNome, false);
  marcarCampo(campoInstagram, false);
  marcarCampo(botaoEscolher, false);
  caixaErro.hidden = true;
}

// "@meuatelie" ou "meuatelie" → { usuario: "meuatelie" }. Em branco vale (o campo é opcional).
function lerInstagram(texto) {
  const usuario = texto.trim().replace(/^@/, "");
  if (usuario && !/^[A-Za-z0-9._]{1,30}$/.test(usuario)) {
    return { erro: "Digite só o nome do perfil: letras, números, ponto ou sublinhado (até 30). Exemplo: meuatelie" };
  }
  return { usuario };
}

// 3250000 → "3,1 MB"
const formatarMB = (bytes) => `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;


// =============================================================================
// O QUADRO DA LOGO
// =============================================================================

// Escreve o ajuste no quadro (o CSS faz o resto) e nos controles. É a ÚNICA porta de entrada do ajuste: ela
// limita e arredonda, então o que aparece na tela é sempre o que o banco vai guardar.
// (As propriedades vão por style.setProperty, que a CSP permite; o atributo style="" ela não permite.)
function mudarAjuste({ zoom = ajuste.zoom, x = ajuste.x, y = ajuste.y }) {
  ajuste = {
    zoom: arredondar(limitar(zoom, ZOOM_MINIMO, ZOOM_MAXIMO)),
    x: arredondar(limitar(x, -POSICAO_MAXIMA, POSICAO_MAXIMA)),
    y: arredondar(limitar(y, -POSICAO_MAXIMA, POSICAO_MAXIMA)),
  };
  quadro.style.setProperty("--logo-zoom", ajuste.zoom);
  quadro.style.setProperty("--logo-x", ajuste.x);
  quadro.style.setProperty("--logo-y", ajuste.y);
  campoZoom.value = ajuste.zoom;
  textoZoom.textContent = `${Math.round(ajuste.zoom * 100)}%`;
}

function mostrarImagem(endereco) {
  imagem.src = endereco;
  imagem.hidden = false;
  textoDoQuadro.hidden = true;
}

function mostrarTextoNoQuadro(texto) {
  imagem.hidden = true;
  textoDoQuadro.textContent = texto;
  textoDoQuadro.hidden = false;
}

// Guarda o endereço "blob:" da imagem que está no quadro e libera o anterior (senão a memória só cresce).
function trocarEndereco(novo) {
  if (enderecoDaImagem) URL.revokeObjectURL(enderecoDaImagem);
  enderecoDaImagem = novo;
}

// A frase ao lado do quadro: de onde vem a imagem que ela está vendo.
function desenharOrigem() {
  if (imagemNova) textoOrigem.textContent = "Imagem nova: ela só é guardada quando você clicar em Salvar.";
  else if (atelie && !atelie.logo_caminho) textoOrigem.textContent = "Ainda não há logo enviada: aparece a que vem com o programa.";
  else textoOrigem.textContent = "";
}

// Se a imagem do quadro não abrir (arquivo estragado), o quadro avisa em vez de mostrar o ícone de imagem quebrada.
imagem.addEventListener("error", () => mostrarTextoNoQuadro("Não foi possível mostrar esta imagem."));

// Zoom: o controle desliza de 100% a 400%.
campoZoom.addEventListener("input", () => mudarAjuste({ zoom: Number(campoZoom.value) }));
botaoCentralizar.addEventListener("click", () => mudarAjuste({ x: 0, y: 0 }));

// Posição, com o mouse (ou o dedo): arrastar a imagem dentro do quadro. O ponteiro fica "preso" ao quadro
// enquanto o botão está apertado, então o arrasto continua mesmo que o mouse saia dele.
let arrasto = null; // enquanto ela segura a imagem: { ponteiro, x0, y0 (onde apertou), x, y (o ajuste de então) }
quadro.addEventListener("pointerdown", (evento) => {
  if (evento.button !== 0 || imagem.hidden || ocupado()) return;
  arrasto = { ponteiro: evento.pointerId, x0: evento.clientX, y0: evento.clientY, x: ajuste.x, y: ajuste.y };
  quadro.setPointerCapture(evento.pointerId);
  quadro.classList.add("logo-quadro--arrastando");
});
quadro.addEventListener("pointermove", (evento) => {
  if (arrasto?.ponteiro !== evento.pointerId) return;
  const caixa = quadro.getBoundingClientRect();
  mudarAjuste({
    x: arrasto.x + ((evento.clientX - arrasto.x0) / caixa.width) * 100, // o ajuste é em % do quadro
    y: arrasto.y + ((evento.clientY - arrasto.y0) / caixa.height) * 100,
  });
});
function soltar(evento) {
  if (arrasto?.ponteiro !== evento.pointerId) return;
  arrasto = null;
  quadro.classList.remove("logo-quadro--arrastando");
}
quadro.addEventListener("pointerup", soltar);
quadro.addEventListener("pointercancel", soltar);

// Posição, com o teclado: as setas, com o quadro em foco (para quem não usa o mouse).
quadro.addEventListener("keydown", (evento) => {
  const direcao = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[evento.key];
  if (!direcao || imagem.hidden || ocupado()) return;
  evento.preventDefault(); // as setas não rolam a página enquanto o quadro está em foco
  mudarAjuste({ x: ajuste.x + direcao[0] * PASSO_DA_SETA, y: ajuste.y + direcao[1] * PASSO_DA_SETA });
});


// =============================================================================
// ESCOLHER UMA IMAGEM
// =============================================================================

// Ela escolheu um arquivo: confere o tipo, o tamanho e se a imagem abre. Só então ele entra no quadro
// (com o ajuste zerado: o ajuste antigo era de outra imagem). Nada é enviado ainda: isso é no Salvar.
async function aoEscolherArquivo() {
  const arquivo = campoArquivo.files[0];
  campoArquivo.value = ""; // sem isto, escolher o mesmo arquivo de novo não dispararia nada
  if (!arquivo) return;
  marcarCampo(botaoEscolher, false);

  if (!EXTENSAO[arquivo.type]) return marcarCampo(botaoEscolher, true, "Escolha uma imagem PNG, JPG ou WEBP.");
  if (arquivo.size > TAMANHO_MAXIMO) {
    return marcarCampo(botaoEscolher, true, `Esta imagem tem ${formatarMB(arquivo.size)} e o limite é 2 MB. Escolha uma menor.`);
  }

  const endereco = URL.createObjectURL(arquivo);
  try {
    const teste = new Image();
    teste.src = endereco;
    await teste.decode(); // erro se o arquivo tem o nome de imagem mas não é uma imagem de verdade
  } catch {
    URL.revokeObjectURL(endereco);
    return marcarCampo(botaoEscolher, true, "Não foi possível abrir esta imagem. Escolha outro arquivo.");
  }

  trocarEndereco(endereco);
  imagemNova = arquivo;
  mostrarImagem(endereco);
  mudarAjuste({ zoom: 1, x: 0, y: 0 });
  desenharOrigem();
}

botaoEscolher.addEventListener("click", () => campoArquivo.click());
campoArquivo.addEventListener("change", aoEscolherArquivo);


// =============================================================================
// CARREGAR
// =============================================================================

// Passa o que está salvo para os campos e para o ajuste do quadro.
function preencher(linha) {
  campoNome.value = linha.nome;
  campoInstagram.value = linha.instagram ? `@${linha.instagram}` : "";
  mudarAjuste({ zoom: Number(linha.logo_zoom), x: Number(linha.logo_x), y: Number(linha.logo_y) });
}

// Baixa a logo salva (ou mostra a do programa, se nenhuma foi enviada). Roda DEPOIS de o formulário liberar:
// uma imagem lenta ou sumida não prende o nome, o Instagram nem o botão Escolher imagem.
async function mostrarLogoSalva(minha) {
  if (!atelie.logo_caminho) {
    trocarEndereco(null);
    mostrarImagem(LOGO_DO_PROGRAMA);
    return;
  }
  mostrarTextoNoQuadro("Carregando…");
  try {
    const arquivo = await esperar(banco.storage.from("logos").download(atelie.logo_caminho)); // um Blob
    if (minha !== carga || imagemNova) return; // ela saiu da tela, ou já escolheu outra imagem enquanto esta baixava
    const endereco = URL.createObjectURL(arquivo);
    trocarEndereco(endereco);
    mostrarImagem(endereco);
  } catch (erro) {
    if (minha !== carga || imagemNova) return;
    mostrarTextoNoQuadro("Não foi possível abrir a logo salva.");
    if (erro.status === 404) {
      // O arquivo não está mais lá (por exemplo, apagado por fora): tentar de novo não resolve, ela escolhe a imagem outra vez.
      tela.avisar("erro", "A logo salva não foi encontrada. Escolha a imagem de novo e clique em Salvar.");
    } else {
      tela.avisar("erro", `Não foi possível abrir a logo salva. ${erro.message}`, mostrarConta);
    }
  }
}

// Chamada pelo main.js cada vez que a aba Minha conta passa a aparecer.
export async function mostrarConta() {
  const minha = ++carga;
  tela.limparAviso(); // o aviso de antes (o "salvo" ou um erro) não acompanha a tela quando ela volta a aparecer
  limparErros();
  bloquear(true);
  mostrarTextoNoQuadro("Carregando…");
  textoOrigem.textContent = "";
  try {
    // maybeSingle: sem nada salvo ainda, devolve null (e não um erro).
    atelie = (await esperar(banco.from("atelie").select(COLUNAS).maybeSingle())) ?? PADRAO;
  } catch (erro) {
    if (minha !== carga) return;
    atelie = null;
    mostrarTextoNoQuadro("Não foi possível carregar."); // (em vez de ficar "Carregando…" para sempre)
    tela.avisar("erro", erro.message, mostrarConta); // sem saber o que está salvo, o formulário fica desativado
    return;
  }
  if (minha !== carga) return; // ela já saiu desta tela (ou pediu de novo): esta resposta não vale mais
  imagemNova = null;
  preencher(atelie);
  desenharOrigem();
  bloquear(false);
  await mostrarLogoSalva(minha);
}

// Chamada pelo main.js quando ela sai do programa: nada do ateliê fica esperando na tela para a próxima pessoa.
export function resetarConta() {
  carga++; // respostas que ainda estão a caminho deixam de valer
  atelie = null;
  imagemNova = null;
  trocarEndereco(null);
  formAtelie.reset();
  limparErros();
  mudarAjuste({ zoom: 1, x: 0, y: 0 });
  mostrarTextoNoQuadro("Carregando…");
  textoOrigem.textContent = "";
  tela.limparAviso();
}


// =============================================================================
// SALVAR
// =============================================================================

// Envia a imagem e devolve o caminho do arquivo NOVO. Cada envio cria um arquivo com nome novo (a hora vai no
// nome): o antigo continua intacto até a tabela passar a apontar para o novo, e o armazenamento nunca precisa
// "substituir" nada.
async function enviarImagem(arquivo) {
  const { data } = await banco.auth.getSession();
  if (!data.session) throw new ErroDeDados("O seu acesso venceu. Feche e abra o programa para entrar de novo.");
  // A primeira pasta do caminho é o id da conta: é o que a regra do bucket exige (cada conta só mexe na própria pasta).
  const caminho = `${data.session.user.id}/logo-${Date.now()}.${EXTENSAO[arquivo.type]}`;
  await esperar(banco.storage.from("logos").upload(caminho, arquivo));
  return caminho;
}

// Apaga um arquivo do armazenamento sem esperar e sem reclamar: se falhar, só sobra um arquivo pequeno esquecido.
function apagarArquivo(caminho) {
  banco.storage.from("logos").remove([caminho])
    .then(({ error }) => { if (error) console.error("Arquivo da logo não apagado:", error); })
    .catch((erro) => console.error("Arquivo da logo não apagado:", erro));
}

async function salvar(evento) {
  evento.preventDefault(); // sem isto o navegador recarregaria a página
  if (!atelie) return;
  limparErros();

  const nome = campoNome.value.trim();
  const { usuario, erro: erroDoInstagram } = lerInstagram(campoInstagram.value);
  if (!nome) marcarCampo(campoNome, true, "Digite o nome do ateliê.");
  if (erroDoInstagram) marcarCampo(campoInstagram, true, erroDoInstagram);
  const primeiroComErro = formAtelie.querySelector(".campo--erro input");
  if (primeiroComErro) {
    primeiroComErro.focus(); // leva o cursor ao primeiro campo que precisa de ajuda
    return;
  }

  await tela.salvando(formAtelie, caixaErro, async () => {
    // 1) A imagem nova vai primeiro para o armazenamento.
    const caminhoNovo = imagemNova ? await enviarImagem(imagemNova) : null;
    // 2) Depois a linha da tabela (cria na primeira vez e atualiza nas outras: uma linha por conta, "user_id" é único).
    let salvo;
    try {
      salvo = await esperar(
        banco
          .from("atelie")
          .upsert(
            {
              nome,
              instagram: usuario,
              logo_caminho: caminhoNovo ?? atelie.logo_caminho,
              logo_zoom: ajuste.zoom,
              logo_x: ajuste.x,
              logo_y: ajuste.y,
            },
            { onConflict: "user_id" },
          )
          .select(COLUNAS)
          .single(),
      );
    } catch (erro) {
      if (caminhoNovo) apagarArquivo(caminhoNovo); // a tabela não guardou: o arquivo que acabou de subir não serve para nada
      throw erro;
    }
    // 3) Deu certo: o arquivo da logo antiga foi substituído e pode ir embora.
    if (caminhoNovo && atelie.logo_caminho) apagarArquivo(atelie.logo_caminho);
    atelie = salvo;
    imagemNova = null;
    preencher(salvo); // mostra o nome sem espaços sobrando e o Instagram com @, como ficaram guardados
    desenharOrigem();
    tela.avisar("ok", "Os dados do ateliê foram salvos.");
  });
}

formAtelie.addEventListener("submit", salvar);

// O erro de um campo some assim que ela mexe nele.
campoNome.addEventListener("input", () => marcarCampo(campoNome, false));
campoInstagram.addEventListener("input", () => marcarCampo(campoInstagram, false));
