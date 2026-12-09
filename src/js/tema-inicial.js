// Aplica o tema (claro ou escuro) ANTES de a página ser desenhada, para não piscar o tema errado.
//
// Este arquivo é um script comum (não um módulo) e fica no <head> do index.html: módulos só rodam depois que a página
// carrega, e aí a janela já teria aparecido toda clara por um instante. O restante da lógica do tema (os botões sol e
// lua, guardar a escolha, a barra de título da janela) está em js/tema.js.
//
// A escolha fica guardada neste computador (localStorage), com o nome "ternura-tema". Sem escolha guardada, o tema é o
// claro: o programa não copia o tema do Windows.
try {
  if (localStorage.getItem("ternura-tema") === "escuro") document.documentElement.dataset.tema = "escuro";
} catch {
  // Sem acesso ao armazenamento (raro): fica no tema claro.
}
