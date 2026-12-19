// Datas, telefones e dinheiro: como o programa guarda e como ele mostra. Mais dois ajudantes de lista.

// "1 criança", "3 crianças"
export const contar = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Ordem alfabética do português (sem ligar para acento nem maiúscula): lista.sort(porNome)
export const porNome = (a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" });

// ---------- Datas ----------

// Hoje, pelo relógio do computador, no formato do banco ("aaaa-mm-dd").
// Não usamos toISOString(): ele dá a data de Greenwich, e depois das 21h em Brasília já seria "amanhã".
export function hoje() {
  const agora = new Date();
  const doisDigitos = (n) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`;
}

// "2026-12-08" vira "08/12/2026". Quebramos o texto em vez de usar Date, que poderia trocar o dia por causa do fuso.
export function formatarData(iso) {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// O dia de um INSTANTE do banco (coluna criado_em), pelo relógio do computador. O banco guarda em horário de
// Greenwich: "2026-12-09T00:30:00+00:00" é 21h30 do dia 08 em Brasília, e vira "08/12/2026".
export function formatarDataDoInstante(texto) {
  const data = new Date(texto);
  const doisDigitos = (n) => String(n).padStart(2, "0");
  return `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)}/${data.getFullYear()}`;
}

// "2026-12-20" vira "20/12", como no cartão do pedido. Se o ano não é o de hoje, ele aparece: "05/01/2027".
export function formatarDataCurta(iso) {
  const [ano, mes, dia] = iso.split("-");
  return ano === hoje().slice(0, 4) ? `${dia}/${mes}` : `${dia}/${mes}/${ano}`;
}

// ---------- Telefones (Brasil) ----------
// No banco guardamos só os números: DDD + telefone, ex.: "11999998888". Na tela eles aparecem
// como "(11) 99999-8888" e a busca compara só os números.

// Confere o que foi digitado no campo. Devolve { numeros, erro }:
//   • campo vazio é permitido (o telefone é opcional): numeros "" e sem erro;
//   • preenchido, precisa ter DDD: 10 números (fixo) ou 11 (celular, com 9 depois do DDD).
export function lerTelefone(texto) {
  let numeros = texto.replace(/\D/g, ""); // fica só com os dígitos: tira parênteses, espaços e traços
  if (!numeros) return { numeros: "", erro: "" };

  numeros = numeros.replace(/^0+/, ""); // "(011) 9..." vira "11 9..."
  if (numeros.length > 11 && numeros.startsWith("55")) numeros = numeros.slice(2); // tira o +55 do Brasil

  if (numeros.length < 10) return { numeros, erro: "Faltam números. Digite o telefone com DDD." };
  if (numeros.length > 11) return { numeros, erro: "Tem números a mais. Digite só o DDD e o telefone." };
  if (numeros.length === 11 && numeros[2] !== "9") return { numeros, erro: "Celular tem 9 depois do DDD. Confira o número." };
  return { numeros, erro: "" };
}

// "11999998888" vira "(11) 99999-8888". Se não tiver o tamanho esperado, devolve como está.
export function formatarTelefone(numeros) {
  const partes = /^(\d{2})(\d{4,5})(\d{4})$/.exec(numeros);
  return partes ? `(${partes[1]}) ${partes[2]}-${partes[3]}` : numeros;
}

// Endereço do WhatsApp para conversar com o número (55 = Brasil). Devolve null se não houver
// um telefone completo, e então a tela esconde o botão. Com `mensagem`, a conversa abre com o texto já escrito
// (o endereço leva o texto codificado: sem "/" solto, que o programa só abre endereços https://wa.me/*).
export function linkDoWhatsApp(numeros, mensagem = "") {
  if (!/^\d{10,11}$/.test(numeros)) return null;
  return `https://wa.me/55${numeros}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ""}`;
}


// ---------- Dinheiro (reais) ----------
// Dentro do programa o dinheiro vive em CENTAVOS inteiros (35000 = R$ 350,00): somar números com vírgula
// (0,1 + 0,2) dá um resultado quebrado no computador, e somar inteiros não dá. O banco guarda reais com
// 2 casas e devolve números como 350 ou 80.5; `centavos()` converte para inteiro, e `emReais()` volta.

// Valor do banco (350, 80.5, "12.30") → centavos inteiros.
export const centavos = (valor) => Math.round(Number(valor) * 100);

// Centavos → número em reais, para mandar ao banco (35000 → 350).
export const emReais = (cents) => cents / 100;

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// 35000 → "R$ 350,00" (o espaço depois do R$ não quebra de linha).
export const formatarReais = (cents) => moeda.format(cents / 100);

// 4850 → "48,50" (sem o R$: é o que vai dentro dos campos de digitar).
export const formatarValor = (cents) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;

const MAIOR_VALOR = 9_999_999; // R$ 99.999,99: acima disso, quase certamente é erro de digitação

// Confere o dinheiro digitado. Aceita "350", "350,5", "1.250,00", "12.5" (ponto como vírgula) e "R$ 80".
// Devolve { centavos, erro }. Campo vazio: centavos null e sem erro (quem chama decide se é obrigatório).
export function lerReais(texto) {
  let t = texto.replace(/R\$|\s/g, "");
  if (!t) return { centavos: null, erro: "" };
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, ""); // 1.250,00 → 1250,00
  else if (/^\d+\.\d{1,2}$/.test(t)) t = t.replace(".", ","); // 12.5 → 12,5

  const partes = /^(\d{1,8})(?:,(\d{1,2}))?$/.exec(t);
  if (!partes) return { centavos: null, erro: "Use só números e vírgula. Exemplo: 350,00." };
  const cents = Number(partes[1]) * 100 + Number((partes[2] ?? "").padEnd(2, "0")); // ",5" são 50 centavos
  if (cents > MAIOR_VALOR) return { centavos: null, erro: "Valor muito alto. Confira se digitou certo." };
  return { centavos: cents, erro: "" };
}
