// A identidade do ateliê (nome, Instagram e logo, com o ajuste de zoom e posição) como ela aparece no que sai
// impresso: recibo, ficha do pedido e relatório (js/impressao.js).
//
// Quem EDITA a identidade é a tela Minha conta (js/conta.js). Este arquivo só LÊ, e divide com ela os dois
// nomes exportados abaixo, para as duas nunca ficarem diferentes.
import { banco } from "./banco.js";
import { esperar } from "./erros.js";

export const COLUNAS_DO_ATELIE = "nome, instagram, logo_caminho, logo_zoom, logo_x, logo_y";
export const LOGO_DO_PROGRAMA = "img/logo-atelie.png"; // a logo que vem com o programa: vale enquanto nenhuma foi enviada
const NOME_DO_PROGRAMA = "Ateliê Ternura Kids"; // vale enquanto o nome do ateliê não foi salvo em Minha conta

// Busca a identidade no banco. Devolve { nome, instagram, logo: { endereco, zoom, x, y }, aviso, liberar }:
//   • `logo.endereco` é um endereço "blob:" (logo enviada) ou o caminho da logo do programa; o ajuste (zoom, x, y)
//     é o mesmo que Minha conta mostra no quadrado, e vale também para a logo do programa;
//   • `aviso` é uma frase para a tela quando o papel vai sair diferente do esperado (ou null);
//   • `liberar()` solta o endereço "blob:" da memória: chame quando o papel já foi impresso.
// Conta que ainda não salvou nada (a tabela está vazia) usa o nome e a logo do programa, sem ajuste.
// Sem internet (ou outro erro do banco) ela lança um ErroDeDados com a frase para a tela.
export async function carregarIdentidade() {
  const linha = (await esperar(banco.from("atelie").select(COLUNAS_DO_ATELIE).maybeSingle())) ?? {};
  const identidade = {
    nome: linha.nome?.trim() || NOME_DO_PROGRAMA,
    instagram: linha.instagram || "", // guardado sem o "@"
    logo: { endereco: LOGO_DO_PROGRAMA, zoom: Number(linha.logo_zoom ?? 1), x: Number(linha.logo_x ?? 0), y: Number(linha.logo_y ?? 0) },
    aviso: null,
    liberar() {},
  };

  if (linha.logo_caminho) {
    try {
      // O bucket das logos é privado: a imagem é baixada com o login e mostrada por um endereço "blob:" (como em Minha conta).
      const arquivo = await esperar(banco.storage.from("logos").download(linha.logo_caminho)); // um Blob
      const endereco = URL.createObjectURL(arquivo);
      identidade.logo.endereco = endereco;
      identidade.liberar = () => URL.revokeObjectURL(endereco);
    } catch (erro) {
      // Sem internet ou servidor fora do ar não adianta insistir (o resto da impressão também falharia): quem chamou mostra a frase.
      // Já o arquivo que sumiu (404) não volta sozinho: o papel sai com a logo do programa e ela é avisada de como arrumar.
      if (erro.status !== 404) throw erro;
      identidade.aviso = "A logo salva não foi encontrada, então o papel saiu com a logo do programa. Escolha a imagem de novo em Minha conta.";
    }
  }
  return identidade;
}
