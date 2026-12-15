# Tipos de roupas: criar e editar (desenho curto)

Data: 15/12/2026. Pedido do Johan, para a mãe usar na ficha de medidas.

## Por quê

Hoje as 5 roupas da ficha (Vestido, Blusa, Calça, Short, Saia) e as medidas delas estão fixas no programa. A mãe às vezes
precisa de outra peça com medidas próprias (o exemplo do Johan foi uma bolsa: "medida x, medida y") e de ajustar as que já
existem. Ela tem que conseguir fazer isso sozinha, pela tela, sem perder medida de nenhuma cliente.

## O que muda na tela

- Na ficha de medidas (da criança e da cliente), o título "Quais peças?" vira **"Tipo de roupas"**.
- Ao lado das caixinhas, dois botões: **"+ Criar"** e **"✎ Editar"**.
- **Criar** abre uma janela: nome da roupa + lista de medidas (cada uma com ✕ para tirar) + "+ Adicionar medida" +
  Voltar/Salvar. Ao salvar, a roupa vira mais uma caixinha, em todas as clientes.
- **Editar** abre uma janela "Qual roupa?" com a lista das roupas; ao escolher uma, abre a mesma janela do Criar já
  preenchida.
- **Sem excluir** roupa (decisão do Johan, para ela não apagar sem querer).
- Nenhuma roupa nova vem pronta (a bolsa foi só exemplo).

## Regras do editar

- Pode trocar o nome da roupa, trocar o nome das medidas e acrescentar medidas.
- Medida que já existe NÃO pode ser removida no editar (removê-la sumiria com esse número nas clientes). O ✕ só aparece nas
  medidas acrescentadas agora, antes de salvar.
- Trocar o nome não perde nada: cada roupa e cada medida tem um código fixo por dentro; o nome é só o que aparece.
- Calça, Short e Saia continuam dividindo as mesmas medidas (como no papel): editar as medidas de uma muda nas três, e a
  janela avisa isso.
- Vestido e Saia continuam só na ficha de menina. As roupas novas aparecem em todas as fichas (menina, menino, cliente).

## Escolhas minhas (o Johan pode mudar)

- Nome da roupa obrigatório, até 40 letras, sem repetir o nome de outra roupa (maiúsculas e acentos não contam).
- Pelo menos 1 medida; nome de medida até 40 letras, sem repetir dentro da mesma roupa; linha de medida em branco é ignorada.
- As medidas da roupa nova seguem a regra das outras: em cm, com vírgula, nenhuma obrigatória.

## Como fica guardado (abordagem escolhida: 1)

Abordagens consideradas:
1. **Uma lista só, na linha do ateliê** (escolhida): coluna nova `atelie.roupas` (jsonb). Sem tabela nova, sem regra de
   segurança nova (a do `atelie` já vale) e a cópia de segurança já leva a coluna (`exportar_dados` usa `to_jsonb`).
2. Tabela nova, uma linha por roupa: regras novas, mudança na cópia de segurança dos dois PCs, e Calça/Short/Saia dividindo
   medidas fica desajeitado.
3. As 5 roupas no código + só as mudanças no banco: juntar "original + mudanças" é o que mais dá erro.

Detalhes:
- Coluna nova, `null` = "use as 5 roupas de hoje" (que continuam no código como ponto de partida). Checagem no banco: é um
  objeto e tem tamanho máximo.
- A lista guarda o que hoje está fixo no `medidas.js`: as peças (código, nome, grupo de medidas, "só menina") e os grupos de
  medidas (código + nome de cada medida). Os códigos das 5 roupas e das medidas de hoje NÃO mudam, então as medidas que as
  clientes já têm continuam valendo sem migração.
- Roupa nova = 1 peça + 1 grupo com o mesmo código curto gerado (nunca tirado do nome). Medida nova = código curto gerado.
  Curtos porque a coluna `medidas` da cliente/criança aceita até 4000 letras.
- O título do grupo sai dos nomes das peças (ex.: "Calça / Short"), então renomear "Calça" já muda o título.
- Salvar a roupa grava SÓ a coluna nova (upsert por `user_id`); o salvar de Minha conta grava só as colunas dela. Se a linha
  do ateliê ainda não existir, ela nasce com nome em branco, que é o mesmo que Minha conta já mostra hoje sem nada salvo.

## Onde a lista é usada

Hoje o formulário, o "Ver medidas", a ficha impressa e o aviso "Apagar medidas que ficaram de fora?" leem as 5 roupas fixas
do `medidas.js`. Tudo isso passa a ler a lista carregada (correção: eu tinha dito que o "Ver medidas" e a impressão
mostrariam a roupa nova sem mudança; não é verdade, mas como Produção, Impressão e Clientes passam pelo mesmo `montarLeitura`,
uma mudança no `medidas.js` cobre os três). Nenhum outro arquivo usa os códigos das roupas (conferido por busca).

- A lista é carregada ao entrar (login) e esquecida ao sair.
- A ficha do formulário é (re)montada a partir da lista.

## Proteções contra perder medida

- **O salvar da cliente/criança guarda o que a tela não conhece.** Se a lista não carregou ou está velha, as medidas de
  roupas/medidas que o formulário não mostra são devolvidas como estavam, em vez de sumirem.
- **Criar e Editar leem a lista do banco na hora de salvar**, aplicam a mudança nessa cópia fresca e só então gravam. Se não
  conseguir ler, não grava (nunca grava as 5 roupas do código por cima de uma lista que não carregou). Isso também cobre o
  PC do Johan e o da mãe mexendo ao mesmo tempo.
- **Criar/editar no meio do formulário não perde o que ela digitou:** antes de remontar a ficha, guardo as caixinhas
  marcadas e o texto de cada campo (do jeito que está, mesmo errado) e devolvo depois. Os botões são `type="button"` (não
  salvam o formulário).

## Atenção (versão instalada)

As versões já publicadas (até a 0.2.5) não conhecem a lista: se uma cliente com medidas de roupa criada (ou de medida
acrescentada) for salva numa versão antiga, essas medidas se perdem. Só usar roupa criada com dados de verdade depois de
publicar a versão nova (o Johan publica com `ferramentas/publicar-versao.ps1`). A migração sozinha não atrapalha as versões
antigas (só acrescenta uma coluna que elas não pedem).

## Banco

Migração no projeto do ateliê (`hwfjggjlzdkfdhdujhxt`, sempre com o `project_id` explícito): só `alter table atelie add
column roupas jsonb` com as checagens. `testar_rls.sql` ganha checagens da coluna nova (outra conta não lê nem grava a lista).

## Fica para o construtor

- Layout exato das janelas (seguir DESIGN.md e os componentes que já existem: `janela.js`, `.botao`, `.campo`).
- Formato exato do jsonb e o tamanho máximo da checagem.
- Onde, no código, a lista é carregada no login (`aplicarSessao` em `main.js` é o candidato).

---

## Adendo (15/12/2026): remover roupa e remover medida (aprovado pelo Johan: "pode sim")

O Johan mudou a regra "sem botão de excluir": agora há **Remover roupa** (botão vermelho na janela Editar roupa, com tela de confirmação) e **remover medida** (✕ também nas medidas que já existem, com confirmação; vale ao Salvar). Ele escolheu a opção **B: esconder, não apagar**.

- **Formato:** a peça ganha `oculta: true` e a medida ganha um 3º item no par: `[código, nome, true]`. Nada é apagado da lista nem das medidas das clientes (`maes.medidas`, `criancas.medidas`). Sem mudança no banco (mesma coluna `roupas`).
- **Escondido some de:** caixinhas, campos, "Qual roupa?", "Ver medidas" e ficha impressa. Um grupo de medidas só some quando TODAS as peças dele estão escondidas (Calça/Short/Saia: esconder só a Short mantém o grupo).
- **Nada se perde ao salvar uma cliente:** o que é escondido se comporta, no `juntarDesconhecidas`, como o que a lista não conhece (volta do banco como estava). O aviso "Apagar medidas que ficaram de fora?" também conta as medidas escondidas de um grupo cuja caixinha foi desmarcada. O aviso "Há medidas de uma roupa que este computador ainda não conhece" NÃO aparece por causa de escondidas (elas são conhecidas).
- **Regras:** dá para remover as 5 de sempre; não dá para remover a última roupa à vista nem a última medida à vista de uma roupa; o nome de uma roupa escondida pode ser reusado; nome de medida escondida não conta para repetido.
- **Trava pedido em produção (pedido do Johan):** não se remove a roupa (nem as medidas dela) se existe pedido **em andamento** (status ativo e etapa diferente de Entregue, o mesmo conjunto do quadro da Produção sem a coluna Entregue) cuja criança (ou a cliente, no pedido da própria cliente) tem a roupa marcada. O aviso diz quais pedidos. Escolhas minhas: (1) a trava vale também para remover **medida** (esconder uma medida mexeria na ficha impressa de um pedido em andamento); (2) "usa a roupa" = a caixinha da roupa está marcada nas medidas de quem é o pedido; para uma medida, qualquer roupa do mesmo grupo marcada; (3) se não der para conferir os pedidos (sem internet), não remove; (4) a conferência é feita na hora do clique e de novo na hora de gravar.
- **Desfazer:** só por SQL meu (tirar `oculta`).
