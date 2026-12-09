// Tela de Entrada (login).
// Aqui só cuidamos do formulário: conferir o que foi digitado, pedir o login ao Supabase e
// mostrar os erros. Quando o login dá certo, o Supabase avisa o js/main.js, que troca de tela.
import { banco } from "./banco.js";
import { marcarCampo } from "./formulario.js";

// Peças da tela que vamos usar (procuradas uma vez só, aqui no começo).
const form = document.querySelector("#form-entrada");
const campoEmail = document.querySelector("#entrada-email");
const campoSenha = document.querySelector("#entrada-senha");
const botao = document.querySelector("#botao-entrar");
const caixaErro = document.querySelector("#entrada-erro");
const textoErro = document.querySelector("#entrada-erro-texto");
const caixaAviso = document.querySelector("#entrada-aviso");

// Tira todos os avisos de erro da tela. (marcarCampo, que liga/desliga o erro de UM campo, vem de js/formulario.js.)
function limparErros() {
  marcarCampo(campoEmail, false);
  marcarCampo(campoSenha, false);
  caixaErro.hidden = true;
}

// Confere o que foi digitado ANTES de usar a internet. Devolve true se está tudo certo.
function conferir(email, senha) {
  if (!email) marcarCampo(campoEmail, true, "Digite o e-mail.");
  else if (!email.includes("@")) marcarCampo(campoEmail, true, "Confira o e-mail: ele precisa ter o @.");
  if (!senha) marcarCampo(campoSenha, true, "Digite a senha.");

  // Leva o cursor direto para o primeiro campo que precisa de ajuda.
  const primeiroComErro = form.querySelector(".campo--erro .campo__entrada");
  primeiroComErro?.focus();
  return !primeiroComErro;
}

// Troca o erro técnico (em inglês) do Supabase por uma frase simples, em português.
function traduzirErro(erro) {
  // Sem internet, ou o servidor não respondeu.
  if (supabase.isAuthRetryableFetchError(erro)) {
    return "Sem conexão com o servidor. Confira a internet e tente de novo.";
  }
  // E-mail ou senha errados. A frase não diz qual dos dois está errado, de propósito:
  // assim ninguém descobre, por tentativa, quais e-mails têm conta.
  if (erro?.code === "invalid_credentials") {
    return "E-mail ou senha incorretos. Confira e tente de novo.";
  }
  // O Supabase limita as tentativas de login por minuto.
  if (erro?.status === 429) {
    return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  }
  return "Não foi possível entrar agora. Tente de novo em instantes.";
}

// Liga ou desliga o "modo enviando": o botão fica desativado para ninguém clicar duas vezes.
function enviando(sim) {
  botao.disabled = sim;
  botao.textContent = sim ? "Entrando…" : "Entrar";
}

// Roda quando ela clica em "Entrar" ou aperta Enter dentro de um campo.
async function aoEnviar(evento) {
  evento.preventDefault(); // sem isto o navegador recarregaria a página ao enviar o formulário
  limparErros();

  const email = campoEmail.value.trim(); // trim() tira espaços do começo e do fim
  const senha = campoSenha.value; // a senha NÃO leva trim: espaço pode fazer parte dela
  if (!conferir(email, senha)) return;

  enviando(true);
  try {
    const { error } = await banco.auth.signInWithPassword({ email, password: senha });
    if (error) throw error; // o Supabase devolve o erro em vez de lançá-lo: lançamos para cair no catch
    // Deu certo: o js/main.js percebe o login e troca de tela sozinho.
  } catch (erro) {
    textoErro.textContent = traduzirErro(erro);
    caixaErro.hidden = false;
    campoSenha.focus();
    campoSenha.select(); // deixa a senha selecionada: é só digitar por cima
  } finally {
    enviando(false); // roda sempre, deu certo ou não
  }
}

// ---------- O que o js/main.js usa ----------

export function iniciarEntrada() {
  form.addEventListener("submit", aoEnviar);
}

// Deixa a tela de Entrada como nova: campos vazios e sem avisos (a senha não fica guardada na tela).
export function limparEntrada() {
  caixaAviso.hidden = true;
  form.reset();
  limparErros();
}

// Mostra o aviso "sem internet para confirmar o acesso" (o js/main.js só chama quando há login guardado).
export function avisarLoginGuardado() {
  caixaAviso.hidden = false;
}

export function focarEmail() {
  campoEmail.focus();
}
