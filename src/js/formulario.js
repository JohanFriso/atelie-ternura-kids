// Ajudantes dos formulários (usados pela tela de Entrada e pela de Clientes).

// Liga ou desliga o erro de UM campo: borda vermelha e, se houver frase, ela aparece escrita embaixo.
// Cada campo fica dentro de um bloco .campo, que tem um parágrafo .campo__dica para essa frase.
// Se o campo tiver uma dica fixa (ex.: "Com DDD"), ela volta ao lugar quando o erro some.
export function marcarCampo(campo, comErro, frase = "") {
  const grupo = campo.closest(".campo");
  const dica = grupo.querySelector(".campo__dica");
  dica.dataset.padrao ??= dica.textContent; // guarda a dica fixa na primeira vez, para devolvê-la depois
  grupo.classList.toggle("campo--erro", comErro);
  if (comErro) campo.setAttribute("aria-invalid", "true"); // avisa quem usa leitor de tela
  else campo.removeAttribute("aria-invalid");
  dica.textContent = comErro ? frase : dica.dataset.padrao;
  dica.hidden = !dica.textContent;
}
