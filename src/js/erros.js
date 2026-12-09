// Erros do banco de dados (Supabase) com frases simples, em português.

// Um erro "de dados": a frase pronta fica em `message`; `codigo` guarda o código técnico do banco
// (por exemplo "23503" = tentou apagar algo que ainda está em uso por um pedido). `status` é o número da
// resposta da internet (404 = não encontrado...) quando o erro veio do servidor; null nos erros feitos à mão.
export class ErroDeDados extends Error {
  constructor(frase, original = null, status = null) {
    super(frase);
    this.codigo = original?.code ?? "";
    this.status = status;
  }
}

// Escolhe a frase conforme o que aconteceu. `status` é o número da resposta da internet:
// 0 = nem chegou a falar com o servidor (sem internet); 401 = login vencido; 5xx = problema do servidor.
function frase(erro, status) {
  // P0002: uma função do banco (salvar_materiais, excluir_mae_com_pedidos) não achou o cadastro: ele já foi excluído.
  // Vem antes do número da resposta porque o servidor devolve 500 para esse código, e "o servidor não respondeu" não é verdade.
  if (erro.code === "P0002") return "Este cadastro não foi encontrado. Talvez ele já tenha sido excluído.";
  if (status === 0) return "Sem conexão com o servidor. Confira a internet e tente de novo.";
  if (status === 401 || /^PGRST30/.test(erro.code ?? "")) return "O seu acesso venceu. Feche e abra o programa para entrar de novo.";
  if (status === 429) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (status >= 500) return "O servidor não respondeu direito. Tente de novo em instantes.";
  return "Não foi possível concluir agora. Tente de novo em instantes.";
}

// Espera uma consulta do Supabase e devolve os dados.
// (Para alterar ou apagar um cadastro, veja esperarAlteracao() mais abaixo.)
// O Supabase não "lança" erro: devolve { data, error, status }. Aqui, se veio erro, lançamos um ErroDeDados
// para a tela mostrar `erro.message` num único lugar (o catch).
export async function esperar(consulta) {
  // O armazenamento de arquivos (a logo) devolve { data, error } sem o número `status`: nesse caso pegamos o
  // número de dentro do erro; sem número nenhum, a requisição nem chegou ao servidor (0, como na lista acima).
  // Nas respostas de dados `status` sempre vem preenchido e nada muda.
  const { data, error, status = Number(error?.statusCode ?? error?.status ?? 0) } = await consulta;
  if (error) {
    console.error("Erro do banco de dados:", status, error); // para quem desenvolve; ela não vê isto
    throw new ErroDeDados(frase(error, status), error, status);
  }
  return data;
}

// Para ALTERAR ou APAGAR um cadastro. Igual ao esperar(), mas avisa quando nenhuma linha foi mexida
// (o cadastro já não existe: foi apagado antes). A consulta precisa terminar com .select("id"),
// que faz o Supabase devolver as linhas alteradas.
export async function esperarAlteracao(consulta) {
  const linhas = await esperar(consulta);
  if (!linhas.length) throw new ErroDeDados("Este cadastro não foi encontrado. Talvez ele já tenha sido excluído.");
  return linhas;
}
