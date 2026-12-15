// A lista de "Tipo de roupas" da ficha de medidas: quais roupas existem e quais medidas cada uma tem.
// Antes ela era fixa no programa (Vestido, Blusa, Calça, Short e Saia); agora a dona do ateliê pode CRIAR roupas e EDITAR
// as que existem, e REMOVER (que aqui é só esconder: nada é apagado), e a lista fica guardada no banco, na coluna `atelie.roupas`.
//
// Este arquivo só faz contas com a lista: não mexe na tela nem no banco (por isso dá para testá-lo no Node:
// ferramentas/testar-roupas.mjs). Quem desenha a ficha e fala com o banco é o js/medidas.js.
//
// O formato da lista (o mesmo que vai para o banco):
//   { "pecas":  [ { "id": "vestido", "nome": "Vestido", "grupo": "vestido", "so": "menina" }, ... ],
//     "grupos": { "vestido": [ ["busto", "Busto"], ... ], ... } }
//   • `pecas` são as caixinhas, na ordem da tela. `grupo` é onde ficam as medidas da peça: Calça, Short e Saia apontam
//     para o MESMO grupo (as mesmas seis medidas, como no papel). `so: "menina"` = a peça só existe na ficha de menina.
//   • `grupos` dá, para cada grupo, as medidas na ordem da tela: [código, nome que aparece].
//   • Remover = esconder: a peça ganha `oculta: true` e a medida ganha um 3º item, `[código, nome, true]`. Nada sai da lista
//     nem das medidas guardadas das clientes; escondido só deixa de aparecer (caixinhas, campos, leitura e ficha impressa).
//   • O banco (jsonb) não guarda a ordem das chaves de um objeto, então nenhuma ordem depende delas: a ordem das caixinhas
//     é a de `pecas`, a dos grupos é a da primeira peça de cada um e a das medidas é a da lista de cada grupo.
//
// Os CÓDIGOS (id da peça, nome do grupo, código da medida) são o que fica gravado nas medidas das clientes; os NOMES são só
// o que aparece. Por isso renomear nunca perde medida. Os códigos das 5 roupas de antes são os mesmos de sempre, e roupa ou
// medida nova ganha um código sorteado (curto, porque as medidas de cada cliente cabem em até 4000 letras no banco).

const LIMITE_DO_NOME = 40;

// As 5 roupas de antes (as fichas de papel). Valem enquanto nada foi salvo no banco (coluna vazia).
// Os nomes das medidas são os do papel: "Tm" é tamanho e "Circ" é circunferência.
export const ROUPAS_PADRAO = {
  pecas: [
    { id: "vestido", nome: "Vestido", grupo: "vestido", so: "menina" },
    { id: "blusa", nome: "Blusa", grupo: "blusa" },
    { id: "calca", nome: "Calça", grupo: "calca_short_saia" },
    { id: "short", nome: "Short", grupo: "calca_short_saia" },
    { id: "saia", nome: "Saia", grupo: "calca_short_saia", so: "menina" },
  ],
  grupos: {
    vestido: [
      ["busto", "Busto"], ["cintura", "Cintura"], ["circ_braco", "Circ braço"], ["tm_manga", "Tm manga"],
      ["corpinho", "Corpinho"], ["costas", "Costas"], ["tm_saia", "Tm saia"], ["quadril", "Quadril"],
      ["circ_pescoco", "Circ pescoço"], ["punho", "Punho"],
    ],
    blusa: [
      ["busto", "Busto"], ["cintura", "Cintura"], ["circ_braco", "Circ braço"], ["circ_pescoco", "Circ pescoço"],
      ["tm_manga", "Tm manga"], ["tm_blusa", "Tm blusa"], ["costas", "Costas"], ["manga_longa", "Manga longa"],
      ["punho", "Punho"],
    ],
    calca_short_saia: [
      ["cintura", "Cintura"], ["quadril", "Quadril"], ["comprimento", "Comprimento"],
      ["circ_coxa", "Circ coxa"], ["gancho_costa", "Gancho costa"], ["gancho_frente", "Gancho frente"],
    ],
  },
};

// A lista como veio do banco. Sem nada salvo (ou com algo fora do formato) vale a lista padrão.
// Devolve sempre uma CÓPIA: quem a recebe pode mexer nela sem estragar a original.
export function lerLista(valor) {
  const valida = Array.isArray(valor?.pecas) && valor.grupos && typeof valor.grupos === "object" && !Array.isArray(valor.grupos);
  return structuredClone(valida ? valor : ROUPAS_PADRAO);
}

// As roupas à vista (as caixinhas) e as medidas à vista de um grupo: o que não está escondido.
export function pecasVisiveis(lista) {
  return lista.pecas.filter((p) => !p.oculta);
}
export function medidasVisiveis(lista, grupo) {
  return (lista.grupos[grupo] ?? []).filter((m) => !m[2]).map(([chave, nome]) => [chave, nome]);
}

// Os grupos de medidas na ordem da tela: a da primeira peça à vista de cada um (grupo cujas peças estão todas escondidas some).
export function gruposEmOrdem(lista) {
  return [...new Set(pecasVisiveis(lista).map((p) => p.grupo))];
}

// O título de um grupo: os nomes das peças MARCADAS dele (ex.: "Calça / Short"); sem nenhuma marcada, todas as do grupo.
export function tituloDoGrupo(lista, grupo, idsMarcados) {
  const doGrupo = pecasVisiveis(lista).filter((p) => p.grupo === grupo);
  const marcadas = doGrupo.filter((p) => idsMarcados.includes(p.id));
  return (marcadas.length ? marcadas : doGrupo).map((p) => p.nome).join(" / ");
}

// Para comparar nomes: sem espaços nas pontas, sem maiúsculas e sem acentos ("Calça " = "calca").
const comparavel = (nome) => nome.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");

// Sorteia um código novo: 6 letras/números minúsculos, começando por letra, que ainda não está em `usados`.
// ("pecas" também é proibido: é o nome da lista de caixinhas dentro das medidas da cliente.)
function novoCodigo(usados) {
  const letras = "abcdefghijklmnopqrstuvwxyz";
  const todos = letras + "0123456789";
  for (;;) {
    const sorteio = crypto.getRandomValues(new Uint8Array(6));
    const codigo = [...sorteio].map((n, i) => (i === 0 ? letras[n % 26] : todos[n % 36])).join("");
    if (codigo !== "pecas" && !usados.has(codigo)) return codigo;
  }
}

// Cria ou edita uma roupa. `roupa` é o que a janela de Criar/Editar manda:
//   { id: código da peça (ou null para criar), nome, medidas: [{ chave: código da medida (ou null se é nova), nome }],
//     remover: [códigos das medidas a esconder] (opcional) }
// Devolve { lista } (uma lista NOVA; a recebida não muda) ou { erro, campo }: `campo` é "nome" ou a posição da medida em
// `roupa.medidas`, para a janela marcar o campo certo.
// Regras: linha de medida nova em branco é ignorada; medida que já existe nunca some (nem se não vier na lista: ninguém
// some da lista: só `remover` esconde, e a escondida continua no lugar com o nome de antes) e fica no lugar de sempre, com o nome
// novo; as medidas novas vão no fim; a peça mantém o grupo e o `so`. Roupa e medida escondidas não contam para nome repetido.
export function aplicarRoupa(lista, roupa) {
  const nova = structuredClone(lista);
  const nome = roupa.nome.trim();
  const editando = roupa.id !== null;
  const peca = editando ? pecasVisiveis(nova).find((p) => p.id === roupa.id) : null;
  if (editando && !peca) return { erro: "Esta roupa não foi encontrada." };

  // 1) O nome da roupa.
  if (!nome) return { erro: "Digite o nome da roupa.", campo: "nome" };
  if (nome.length > LIMITE_DO_NOME) return { erro: `O nome da roupa pode ter até ${LIMITE_DO_NOME} letras.`, campo: "nome" };
  if (pecasVisiveis(nova).some((p) => p !== peca && comparavel(p.nome) === comparavel(nome))) {
    return { erro: `Já existe uma roupa com o nome ${nome}.`, campo: "nome" };
  }

  // 2) As medidas. `existentes` = as do grupo (só no editar), com o nome que vier da janela.
  const doGrupo = editando ? nova.grupos[peca.grupo] : [];
  const existentes = new Map(doGrupo.filter((m) => !m[2]).map(([chave, nomeDaMedida]) => [chave, nomeDaMedida]));
  const aEsconder = new Set((roupa.remover ?? []).filter((chave) => existentes.has(chave)));
  const novas = []; // [posição na janela, nome]
  for (const [posicao, medida] of roupa.medidas.entries()) {
    const nomeDaMedida = medida.nome.trim();
    if (aEsconder.has(medida.chave)) continue; // ela está sendo removida: o nome que veio não importa
    if (medida.chave !== null && existentes.has(medida.chave)) {
      if (!nomeDaMedida) return { erro: "Toda medida que já existe precisa de um nome.", campo: posicao };
      existentes.set(medida.chave, nomeDaMedida);
    } else if (nomeDaMedida) {
      novas.push([posicao, nomeDaMedida]);
    }
  }
  const aindaVisiveis = [...existentes.keys()].filter((chave) => !aEsconder.has(chave));
  if (!aindaVisiveis.length && !novas.length) return { erro: "Coloque pelo menos uma medida.", campo: 0 };

  // Nome longo ou repetido: confere na ordem da janela, e as que não vieram da janela (continuam como estão) contam primeiro.
  const vistos = new Set();
  const naJanela = new Set(roupa.medidas.map((m) => m.chave));
  for (const [chave, nomeDaMedida] of existentes) if (!naJanela.has(chave) && !aEsconder.has(chave)) vistos.add(comparavel(nomeDaMedida));
  for (const [posicao, medida] of roupa.medidas.entries()) {
    const nomeDaMedida = medida.nome.trim();
    if (!nomeDaMedida || aEsconder.has(medida.chave)) continue;
    if (nomeDaMedida.length > LIMITE_DO_NOME) return { erro: `O nome de cada medida pode ter até ${LIMITE_DO_NOME} letras.`, campo: posicao };
    if (vistos.has(comparavel(nomeDaMedida))) return { erro: `Esta roupa já tem uma medida chamada ${nomeDaMedida}.`, campo: posicao };
    vistos.add(comparavel(nomeDaMedida));
  }

  // 3) Tudo certo: monta a lista nova.
  if (editando) {
    peca.nome = nome;
  } else {
    const id = novoCodigo(new Set([...nova.pecas.map((p) => p.id), ...Object.keys(nova.grupos)]));
    nova.pecas.push({ id, nome, grupo: id });
    nova.grupos[id] = [];
  }
  const grupo = editando ? peca.grupo : nova.pecas.at(-1).grupo;
  // Tudo o que o grupo já tinha continua no lugar (as escondidas com o nome de antes); só a lista `aEsconder` ganha o `true`.
  const medidas = doGrupo.map(([chave, nomeAntes, escondida]) =>
    escondida ? [chave, nomeAntes, true] : aEsconder.has(chave) ? [chave, nomeAntes, true] : [chave, existentes.get(chave)]);
  const codigos = new Set(doGrupo.map(([chave]) => chave));
  for (const [, nomeDaMedida] of novas) {
    const chave = novoCodigo(codigos);
    codigos.add(chave);
    medidas.push([chave, nomeDaMedida]);
  }
  nova.grupos[grupo] = medidas;
  return { lista: nova };
}

// Esconde uma roupa (o "Remover roupa"): devolve { lista } com a peça marcada `oculta`, ou { erro }. Não deixa esconder a última
// roupa à vista. As medidas dela continuam guardadas, na lista e nas clientes. Quem chama confere antes se há pedido em andamento.
export function ocultarRoupa(lista, id) {
  const a_vista = pecasVisiveis(lista);
  if (!a_vista.some((p) => p.id === id)) return { erro: "Esta roupa não foi encontrada." };
  if (a_vista.length === 1) return { erro: "Não dá para remover a última roupa." };
  const nova = structuredClone(lista);
  nova.pecas.find((p) => p.id === id).oculta = true;
  return { lista: nova };
}

// O grupo `grupo` tem, nas medidas que vieram do banco (`original`), alguma medida que NÃO aparece em campo nenhum (a lista não
// conhece, ou está escondida)? Serve ao aviso "Apagar medidas que ficaram de fora?": desmarcar a caixinha apaga também elas.
export function temForaDaTela(original, lista, grupo) {
  const aVista = new Set(medidasVisiveis(lista, grupo).map(([chave]) => chave));
  return Object.keys(original?.[grupo] ?? {}).some((chave) => !aVista.has(chave));
}

// Os grupos de medidas (nas `medidas` de uma cliente ou criança, como vieram do banco) cujas ÚNICAS roupas marcadas estão
// escondidas (ex.: um menino que só tinha a Short marcada, e a Short foi removida). Essas medidas continuam guardadas, mas
// nenhuma roupa à vista as mostra: a ficha não pergunta se pode apagá-las (não apaga), a leitura não as mostra e o salvar as devolve.
// Esta é a ÚNICA regra para isso: ficha, leitura e juntarDesconhecidas usam esta função.
export function gruposSoDeEscondidas(medidas, lista) {
  const marcadas = Array.isArray(medidas?.pecas) ? medidas.pecas : [];
  const gruposDe = (pecas) => new Set(pecas.filter((p) => marcadas.includes(p.id)).map((p) => p.grupo));
  const comEscondida = gruposDe(lista.pecas.filter((p) => p.oculta));
  const comVisivel = gruposDe(pecasVisiveis(lista));
  return new Set([...comEscondida].filter((grupo) => !comVisivel.has(grupo)));
}

// Quais pedidos EM ANDAMENTO usam alguma das roupas `idsDePecas`? `pedidos` vêm do banco já filtrados (ativos, fora da coluna
// Entregue), cada um com { produto, crianca_id, criancas: {nome, medidas}|null, maes: {nome, medidas} }. "Usa" = a caixinha da
// roupa está marcada nas medidas de QUEM É o pedido (a criança, ou a cliente no pedido dela). Devolve [{ quem, produto }].
export function pedidosQueUsam(pedidos, idsDePecas) {
  return pedidos
    .filter((p) => {
      const dono = p.crianca_id ? p.criancas : p.maes;
      const marcadas = Array.isArray(dono?.medidas?.pecas) ? dono.medidas.pecas : [];
      return idsDePecas.some((id) => marcadas.includes(id));
    })
    .map((p) => ({ quem: (p.crianca_id ? p.criancas : p.maes).nome, produto: p.produto }));
}

// A frase de quando NÃO se pode remover porque há pedido em andamento que usa a roupa. `oQue`: "roupa" ou "medida".
export function fraseDePedidosEmAndamento(pedidos, oQue) {
  const varios = pedidos.length > 1;
  const nomes = pedidos.slice(0, 5).map((p) => `${p.quem} (${p.produto})`).join(", ");
  const resto = varios && pedidos.length > 5 ? ` e mais ${pedidos.length - 5}` : "";
  const usa = oQue === "roupa" ? "esta roupa" : "as medidas desta roupa";
  return `Não dá para remover ${oQue === "roupa" ? "esta roupa" : "esta medida"} agora: ${varios ? "há pedidos em andamento que usam" : "há um pedido em andamento que usa"} ${usa}: ${nomes}${resto}. Termine ou entregue ${varios ? "esses pedidos" : "esse pedido"} e tente de novo.`;
}

// O grupo `grupo` tem, nas medidas que vieram do banco (`original`), alguma medida que a lista não conhece (e que por isso
// não aparece em nenhum campo)? (Escondida é conhecida: ela é contada por temForaDaTela, não aqui.) Serve ao aviso "Apagar medidas que ficaram de fora?": desmarcar a caixinha apaga também elas.
export function temDesconhecidas(original, lista, grupo) {
  const conhecidas = new Set((lista.grupos[grupo] ?? []).map(([chave]) => chave));
  return Object.keys(original?.[grupo] ?? {}).some((chave) => !conhecidas.has(chave));
}

// As medidas (de uma cliente ou criança, como vieram do banco) têm algum grupo ou alguma medida que a lista desta tela não
// conhece? Serve à leitura ("Ver medidas" e a ficha impressa): ela só mostra o que a lista conhece, e avisa quando falta algo.
export function temMedidasDesconhecidas(medidas, lista) {
  return Object.entries(medidas ?? {}).some(([grupo, valores]) => {
    if (grupo === "pecas") return false;
    if (!Object.hasOwn(lista.grupos, grupo)) return Object.keys(valores ?? {}).length > 0;
    return temDesconhecidas(medidas, lista, grupo);
  });
}

// As medidas num texto que não depende da ordem (chaves em ordem alfabética e caixinhas marcadas em ordem), para responder
// "as medidas mudaram desde que o formulário abriu?" (o que decide a data "Medidas de"). A ordem das chaves muda sozinha
// quando a lista de roupas chega depois de o formulário abrir, e isso não é mudança de medida.
export function textoComparavel(medidas) {
  const ordenar = (valor) =>
    Array.isArray(valor) ? [...valor].sort()
      : valor && typeof valor === "object" ? Object.fromEntries(Object.keys(valor).sort().map((chave) => [chave, ordenar(valor[chave])]))
        : valor;
  return JSON.stringify(ordenar(medidas ?? {}));
}

// O salvar da cliente/criança guarda o que a TELA leu (`lidas`). Mas a tela só conhece o que está na lista que ela tem:
// se a lista não carregou (sem internet) ou ficou velha (mudada no outro computador), medidas de roupas que ela não conhece
// sumiriam ao salvar. Esta função devolve, do que veio do banco (`original`):
//   • os grupos de medidas que a lista não conhece, e as peças (caixinhas marcadas) que ela não conhece;
//   • num grupo conhecido E à vista (`gruposAVista`), as medidas que a lista não conhece.
// ESCONDIDO conta como desconhecido: a medida escondida de um grupo à vista volta; a roupa escondida que estava marcada continua
// marcada e, se nenhuma roupa à vista mostra o grupo dela, as medidas do grupo voltam inteiras.
// Grupo conhecido que não está à vista (caixinha desmarcada, que ela confirmou) não devolve nada. Medida à vista que ela
// apagou na tela também não volta.
export function juntarDesconhecidas(original, lidas, lista, gruposAVista) {
  if (!original || typeof original !== "object") original = {};
  const resultado = structuredClone(lidas);
  const grupos = lista.grupos;
  const aVista = new Set(pecasVisiveis(lista).map((p) => p.id));
  // As caixinhas do banco que a tela não mostra (roupa que a lista não conhece, ou escondida) continuam marcadas.
  const pecasForaDaTela = (Array.isArray(original.pecas) ? original.pecas : []).filter((id) => !aVista.has(id));
  const soDeEscondidas = gruposSoDeEscondidas(original, lista);
  for (const [nome, valores] of Object.entries(original)) {
    if (nome === "pecas") continue;
    if (!Object.hasOwn(grupos, nome)) {
      resultado[nome] = structuredClone(valores); // grupo que a lista não conhece
    } else if (gruposAVista.has(nome)) {
      const aparecem = new Set(medidasVisiveis(lista, nome).map(([chave]) => chave));
      const foraDaTela = Object.entries(valores ?? {}).filter(([chave]) => !aparecem.has(chave));
      if (foraDaTela.length) resultado[nome] = { ...Object.fromEntries(foraDaTela), ...resultado[nome] };
    } else if (soDeEscondidas.has(nome)) {
      resultado[nome] = structuredClone(valores); // só roupa escondida usa este grupo agora
    }
  }
  // As caixinhas marcadas na tela só valem se o grupo delas ficou com medidas (as lidas ou as devolvidas do banco): marcada
  // sem nenhuma medida não guarda nada, mas marcada com medida que a tela não conhece continua marcada.
  const grupoDe = new Map(lista.pecas.map((p) => [p.id, p.grupo]));
  const marcadas = (resultado.pecas ?? []).filter((id) => Object.hasOwn(resultado, grupoDe.get(id)));
  // A marca de uma roupa escondida só fica se o grupo dela ficou com medidas (senão sobraria uma marca solta, sem dados); a de
  // roupa que a lista nem conhece fica sempre.
  const grupoDeFora = new Map(lista.pecas.map((p) => [p.id, p.grupo]));
  const foraQueFicam = pecasForaDaTela.filter((id) => !grupoDeFora.has(id) || Object.hasOwn(resultado, grupoDeFora.get(id)));
  const pecas = [...marcadas, ...foraQueFicam];
  delete resultado.pecas;
  return Object.keys(resultado).length ? { pecas, ...resultado } : {};
}
