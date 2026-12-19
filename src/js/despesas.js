// As contas das despesas avulsas (aluguel, embalagem, frete...), sem tela e sem banco: o que a janela "Nova despesa" confere antes de
// gravar e as somas que a tela Financeiro mostra. O teste está em ferramentas/testar-despesas.mjs.
import { centavos, emReais, lerReais } from "./formatos.js";

// As categorias que a janela oferece. O banco aceita qualquer texto de 1 a 60 letras (assim dá para mudar esta lista sem mexer nele, e uma
// despesa antiga de uma categoria que saiu da lista continua aparecendo).
export const CATEGORIAS = [
  "Aluguel",
  "Luz, água e internet",
  "Embalagem",
  "Frete e transporte",
  "Máquinas e ferramentas",
  "Divulgação",
  "Impostos (MEI)",
  "Outras",
];

const dataValida = (texto) => /^\d{4}-\d{2}-\d{2}$/.test(texto);

// O que o campo "Mês" entrega: "aaaa-mm", com o mês de 01 a 12 e o ano de 4 dígitos (de 1970 em diante). Vazio (ela apagou) ou torto = false.
export const mesValido = (mes) => /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) && Number(mes.slice(0, 4)) >= 1970;

// "2026-12" → o primeiro e o último dia do mês: { de: "2026-12-01", ate: "2026-12-31" }.
export function limitesDoMes(mes) {
  const [ano, numero] = mes.split("-").map(Number);
  const ultimo = new Date(ano, numero, 0).getDate(); // o dia 0 do mês seguinte é o último deste
  return { de: `${mes}-01`, ate: `${mes}-${String(ultimo).padStart(2, "0")}` };
}

// A soma das despesas de uma lista, em centavos (somar em reais com vírgula dá erros como 0,1 + 0,2).
export const totalDasDespesas = (lista) => lista.reduce((soma, despesa) => soma + centavos(despesa.valor), 0);

// Confere o que foi digitado: `campos` = { data, categoria, descricao, valor } (tudo texto, como está na tela).
// Tudo certo: devolve { dados, erros: null } com `dados` pronto para o banco (valor em reais, descrição vazia = null).
// Senão: { dados: null, erros } com uma frase por campo errado ({ data, categoria, descricao, valor }). Data no futuro vale: dá para lançar
// um boleto que ainda vai ser pago (ele conta no mês da data).
export function conferirDespesa(campos) {
  const erros = {};

  if (!campos.data) erros.data = "Escolha a data.";
  else if (!dataValida(campos.data)) erros.data = "Confira o ano da data.";

  const categoria = campos.categoria.trim();
  if (!categoria) erros.categoria = "Escolha a categoria.";
  else if (categoria.length > 60) erros.categoria = "A categoria pode ter até 60 letras.";

  const descricao = campos.descricao.trim();
  if (descricao.length > 200) erros.descricao = "A descrição pode ter até 200 letras.";

  const valor = lerReais(campos.valor);
  if (valor.erro) erros.valor = valor.erro;
  else if (valor.centavos === null) erros.valor = "Digite o valor.";
  else if (valor.centavos === 0) erros.valor = "O valor precisa ser maior que zero.";

  if (Object.keys(erros).length) return { dados: null, erros };
  return { dados: { data: campos.data, categoria, descricao: descricao || null, valor: emReais(valor.centavos) }, erros: null };
}
