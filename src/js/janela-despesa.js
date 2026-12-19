// A janela "Nova despesa" / "Editar despesa" da parte Financeiro da tela Vendas. Uma despesa avulsa é dinheiro que saiu do ateliê além dos
// materiais dos pedidos (aluguel, luz, embalagem, frete...). A conferência do que foi digitado está em js/despesas.js (conferirDespesa).
import { banco } from "./banco.js";
import { h, icone } from "./dom.js";
import { esperar, esperarAlteracao } from "./erros.js";
import { marcarCampo } from "./formulario.js";
import { abrirJanela } from "./janela.js";
import { centavos, formatarValor } from "./formatos.js";
import { CATEGORIAS, conferirDespesa } from "./despesas.js";
import { campo, texto } from "./janela-pedido.js";

// `tela` = a tela Vendas (js/tela.js: o "modo salvando" e os avisos). `despesa` = a linha do banco que está sendo editada, ou null para uma nova.
// `dia` = a data que a despesa nova já traz. `aoSalvar({ dia, editou })` roda depois de o banco gravar.
export function abrirDespesa({ tela, despesa = null, dia, aoSalvar }) {
  const editando = despesa !== null;
  abrirJanela(editando ? "Editar despesa" : "Nova despesa", (conteudo, fechar) => {
    const idDaDespesa = crypto.randomUUID(); // gerado aqui: se a resposta se perder e ela tentar de novo, o banco recusa a duplicata (23505)

    const data = h("input", { class: "campo__entrada", type: "date" });
    data.value = editando ? despesa.data : dia;

    // Uma despesa antiga de uma categoria que saiu da lista continua podendo ser editada: a categoria dela entra como opção a mais.
    const categorias = editando && !CATEGORIAS.includes(despesa.categoria) ? [...CATEGORIAS, despesa.categoria] : CATEGORIAS;
    const categoria = h("select", { class: "campo__entrada" }, h("option", { value: "" }, "Escolha…"), categorias.map((nome) => h("option", { value: nome }, nome)));
    categoria.value = editando ? despesa.categoria : "";

    const descricao = texto(editando ? (despesa.descricao ?? "") : "", { maxlength: "200", placeholder: "Ex.: Aluguel de dezembro" });
    const valor = texto(editando ? formatarValor(centavos(despesa.valor)) : "", { inputmode: "decimal", placeholder: "Ex.: 45,00" });
    const caixaDeErro = h("p", { class: "mensagem mensagem--erro", role: "alert", hidden: true }, icone("alerta"), h("span"));

    const form = h(
      "form",
      { class: "pilha", novalidate: true, onsubmit: salvar },
      h("div", { class: "campos-linha" }, campo("Data", data), campo("Valor (R$)", valor)),
      campo("Categoria", categoria),
      campo("Descrição (opcional)", descricao),
      caixaDeErro,
      h(
        "div",
        { class: "dialogo__acoes" },
        h("button", { class: "botao botao--contorno", type: "button", onclick: fechar }, "Cancelar"),
        h("button", { class: "botao", type: "submit" }, editando ? "Salvar" : "Registrar despesa"),
      ),
    );
    form.addEventListener("input", (evento) => marcarCampo(evento.target, false));
    conteudo.append(form);
    valor.focus();

    async function salvar(evento) {
      evento.preventDefault();
      caixaDeErro.hidden = true;
      const campos = { data, categoria, descricao, valor };
      const { dados, erros } = conferirDespesa({ data: data.value, categoria: categoria.value, descricao: descricao.value, valor: valor.value });
      for (const [chave, entrada] of Object.entries(campos)) marcarCampo(entrada, Boolean(erros?.[chave]), erros?.[chave] ?? "");
      if (erros) return form.querySelector(".campo--erro input, .campo--erro select").focus(); // leva o cursor ao primeiro campo que precisa de ajuda

      await tela.salvando(form, caixaDeErro, async () => {
        if (editando) {
          await esperarAlteracao(banco.from("despesas").update(dados).eq("id", despesa.id).select("id"));
        } else {
          try {
            await esperar(banco.from("despesas").insert({ id: idDaDespesa, ...dados }));
          } catch (erro) {
            if (erro.codigo !== "23505") throw erro; // 23505 = já estava salva (a resposta anterior se perdeu)
          }
        }
        fechar();
        aoSalvar({ dia: dados.data, editou: editando });
      });
    }
  });
}
