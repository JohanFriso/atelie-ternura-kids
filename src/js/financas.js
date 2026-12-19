// As contas do Financeiro (Etapa 3B), sem tela e sem banco: o resultado de um mês (Entrou / Saiu / Sobrou), os nomes dos meses e o eixo do
// gráfico dos últimos 12 meses. O teste está em ferramentas/testar-financas.mjs.
import { centavos } from "./formatos.js";

const NOMES_DOS_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// "2026-12" → "dezembro de 2026"
export const nomeDoMes = (mes) => `${NOMES_DOS_MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
// "2026-12" → "dez" (a letra pequena embaixo de cada coluna do gráfico); com `comAno`, "dez/26" (o gráfico põe o ano na primeira coluna e em cada janeiro)
export const abreviacaoDoMes = (mes, comAno = false) => NOMES_DOS_MESES[Number(mes.slice(5, 7)) - 1].slice(0, 3) + (comAno ? `/${mes.slice(2, 4)}` : "");

// Um mês da função resumo_financeiro do banco ({ entrou, materiais, despesas }, em reais) → centavos, com as duas contas:
//   Saiu = materiais dos pedidos feitos no mês + despesas avulsas do mês;   Sobrou = Entrou − Saiu (negativo quando saiu mais do que entrou).
export function resultadoDoMes(mes) {
  const entrou = centavos(mes.entrou);
  const materiais = centavos(mes.materiais);
  const despesas = centavos(mes.despesas);
  const saiu = materiais + despesas;
  return { entrou, materiais, despesas, saiu, sobrou: entrou - saiu };
}

// O eixo vertical do gráfico para um maior valor (em centavos): `topo` cobre o maior valor e `marcas` vão de 0 até o topo a passos iguais, em
// reais redondos (passos de 1, 2 ou 5 vezes uma potência de 10; nunca menos de R$ 1, para não aparecerem centavos). De R$ 10.000 para cima o
// eixo é `compacto` ("5 mil" em vez de "R$ 5.000"). Sem movimento nenhum (0), o eixo vai até R$ 100 para o gráfico não ficar sem escala.
export function eixoDoGrafico(maiorEmCentavos) {
  if (maiorEmCentavos <= 0) return { topo: 10000, marcas: [0, 5000, 10000], compacto: false };
  const reais = maiorEmCentavos / 100;
  const aproximado = Math.max(reais / 4, 1); // mais ou menos 4 intervalos
  const potencia = 10 ** Math.floor(Math.log10(aproximado));
  const passo = [1, 2, 5, 10].map((vezes) => vezes * potencia).find((candidato) => candidato >= aproximado);
  const intervalos = Math.ceil(reais / passo);
  const marcas = Array.from({ length: intervalos + 1 }, (_, i) => i * passo * 100);
  const topo = marcas.at(-1);
  return { topo, marcas, compacto: topo >= 1_000_000 };
}

// O texto de uma marca do eixo: "R$ 1.500", ou "15 mil" no eixo compacto (o "R$" fica no título do gráfico). Um estilo só por eixo.
export function rotuloDoEixo(emCentavos, compacto) {
  const reais = emCentavos / 100;
  if (compacto) return reais === 0 ? "0" : `${reais / 1000} mil`;
  return `R$ ${reais.toLocaleString("pt-BR")}`;
}
