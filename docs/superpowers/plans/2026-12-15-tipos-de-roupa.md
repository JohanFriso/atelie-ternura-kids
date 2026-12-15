# Tipos de roupas (criar e editar): plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:subagent-driven-development (recomendada) ou superpowers:executing-plans,
> tarefa por tarefa. Os passos usam caixinhas (`- [ ]`).

**Objetivo:** a mãe cria roupas novas e edita as que existem (nome da roupa, nome das medidas, medidas a mais) na ficha de
medidas, sem nunca perder medida de cliente.

**Arquitetura:** a lista de roupas vira dado: coluna `atelie.roupas` (jsonb), com as 5 roupas de hoje como ponto de partida
quando a coluna está vazia. Um arquivo novo e puro (`roupas.js`, testável no Node) faz a lógica: lista padrão, criar/editar com
validação, título dos grupos e a "junta" que devolve o que a tela não conhece. O `medidas.js` passa a desenhar a ficha e a
leitura a partir da lista carregada. As janelas Criar/Editar ficam num arquivo próprio (`janela-roupa.js`).

**Tecnologia:** JS puro em módulos (sem bundler), Supabase (supabase-js 2.120 local), Tauri 2, testes em Node puro
(`node:assert`), migração pelo conector do Supabase.

**Desenho:** `docs/superpowers/specs/2026-12-15-tipos-de-roupa-design.md` (aprovado pelo Johan em 15/12/2026).

## Regras gerais

- Comentários e textos de tela em português, no estilo dos arquivos vizinhos.
- Supabase: SEMPRE `project_id` `hwfjggjlzdkfdhdujhxt`. Nunca outro projeto.
- Sem commit, push ou publicação sem o Johan pedir. Parar ao fim das Etapas A e B, dizer como testar e esperar o ok.
- CSP: sem `style="..."` e sem JS dentro do HTML.
- Os códigos de hoje NÃO mudam: peças `vestido`, `blusa`, `calca`, `short`, `saia`; grupos `vestido`, `blusa`,
  `calca_short_saia`; as chaves de medida atuais (`busto`, `tm_manga`...). As medidas já gravadas têm de continuar valendo.
- Formato da coluna `atelie.roupas` (a ordem das caixinhas é a ordem de `pecas`; a dos grupos é a da 1ª peça de cada um;
  a ordem das medidas é a do array; o jsonb do Postgres NÃO guarda ordem de chaves de objeto, por isso nada depende dela):
  ```json
  { "pecas":  [ { "id": "vestido", "nome": "Vestido", "grupo": "vestido", "so": "menina" }, … ],
    "grupos": { "vestido": [ ["busto", "Busto"], … ], … } }
  ```
- Código gerado (roupa nova, medida nova): 6 letras/números minúsculos, começando por letra, diferente de `pecas` e de todo
  código já usado (peças + grupos para roupa; medidas do grupo para medida). Roupa nova = peça + grupo com o MESMO código.
- Frases de validação (exatas): "Digite o nome da roupa." · "O nome da roupa pode ter até 40 letras." ·
  "Já existe uma roupa com o nome {nome}." · "Coloque pelo menos uma medida." · "O nome de cada medida pode ter até 40 letras." ·
  "Esta roupa já tem uma medida chamada {nome}." · "Toda medida que já existe precisa de um nome." ·
  "Esta roupa não foi encontrada.". Nomes comparados sem espaços nas pontas, sem maiúsculas e sem acentos.

## Pontos de atenção na revisão

1. Lista que não carregou (sem internet ao entrar) + salvar uma cliente que tem medida de roupa criada: a medida continua no banco.
2. Lista que chega DEPOIS de o formulário abrir (login lento): os campos da roupa criada aparecem já preenchidos com o que
   está no banco, e salvar não apaga nada.
3. Criar ou editar roupa com o cadastro pela metade (inclusive texto errado, como "abc", num campo): tudo volta como estava.
4. Editar Calça muda as medidas de Short e Saia; renomear Calça muda o título "Calça / Short".
5. Cliente salva com dados da roupa em versão antiga: não há como proteger (só avisar; já está no desenho).

---

## Etapa A (o Johan testa ao fim: só o título muda na tela)

### Task 1 (Tarefa 1): lógica pura das roupas (`roupas.js`) com teste no Node

**Arquivos:**
- Criar: `src/js/roupas.js` (sem `import` de nada que mexa em `document` ou no banco)
- Criar: `ferramentas/testar-roupas.mjs` (mesmo estilo do `ferramentas/testar-atualizacao-sozinha.mjs`: imprime
  "todos os cenários passaram" e sai com código 0; senão mostra qual falhou e sai com 1)

**Interfaces (produz):**
- `ROUPAS_PADRAO`: a lista no formato acima, com exatamente as peças, os grupos, o `so: "menina"` de Vestido e Saia e as
  medidas (códigos e nomes) que hoje estão em `PECAS`/`BLOCOS` do `src/js/medidas.js`.
- `lerLista(valor) → lista`: `valor` sem `pecas` (array) e `grupos` (objeto) → cópia nova de `ROUPAS_PADRAO`; senão cópia de `valor`.
- `gruposEmOrdem(lista) → string[]`.
- `tituloDoGrupo(lista, grupo, idsMarcados) → string`: nomes das peças marcadas do grupo unidos por " / "; nenhuma marcada →
  todas as do grupo.
- `aplicarRoupa(lista, roupa) → { lista } | { erro, campo }`, com `roupa = { id: string|null, nome, medidas: [{ chave: string|null, nome }] }`.
  `id` null = criar; `chave` null = medida nova; `campo` = `"nome"` ou o índice da medida em `roupa.medidas` (para a tela
  marcar o campo). Nunca altera a `lista` recebida. Linhas com nome em branco e `chave` null são ignoradas. No editar, as
  medidas existentes ficam na ordem de antes (com o nome novo) e as novas vão no fim; medida existente que não veio em
  `roupa.medidas` continua (ninguém remove medida); `so` e `grupo` da peça não mudam.
- `juntarDesconhecidas(original, lidas, lista, gruposAVista: Set) → medidas`: parte de `lidas` (o que o formulário leu) e
  devolve do `original` (o que veio do banco): grupos que a lista não conhece; peças (`pecas`) que a lista não conhece; e, num
  grupo conhecido E à vista, as chaves de medida que a lista não conhece. Grupo conhecido escondido não devolve nada (ela
  confirmou apagar). Sem nenhum grupo no resultado → `{}`.

- [ ] **Passo 1: escrever o teste** com estes cenários (todos com `assert.deepEqual`/`assert.equal`):
  - `lerLista(null)` é igual a `ROUPAS_PADRAO` e mexer nela não muda `ROUPAS_PADRAO`; `lerLista({})` e `lerLista("x")` também dão o padrão.
  - `ROUPAS_PADRAO`: ids das peças `["vestido","blusa","calca","short","saia"]`; `so === "menina"` só em vestido e saia;
    `calca`, `short` e `saia` com grupo `calca_short_saia`; chaves do grupo `vestido` = `busto, cintura, circ_braco, tm_manga,
    corpinho, costas, tm_saia, quadril, circ_pescoco, punho` (e as de `blusa` e `calca_short_saia` iguais às do `medidas.js` de hoje).
  - `gruposEmOrdem(padrão)` → `["vestido","blusa","calca_short_saia"]`.
  - `tituloDoGrupo(padrão, "calca_short_saia", ["calca","short"])` → `"Calça / Short"`; com `[]` → `"Calça / Short / Saia"`.
  - Criar `{ id: null, nome: "  Bolsa ", medidas: [{chave:null,nome:"Largura"},{chave:null,nome:""},{chave:null,nome:"Altura"}] }`:
    última peça `{ nome: "Bolsa", grupo: <mesmo id> }`, id com 6 caracteres que casa `/^[a-z][a-z0-9]{5}$/`, grupo com 2
    medidas `["Largura","Altura"]` e chaves diferentes entre si; a lista de entrada não mudou.
  - Erros do criar (frase e `campo`): nome vazio (`"nome"`); 41 letras (`"nome"`); `"calca"` e `"CALÇA "` → "Já existe uma
    roupa com o nome calca."/… (`"nome"`); só linhas vazias → "Coloque pelo menos uma medida."; medida com 41 letras → `campo` = índice
    dela; `"Altura"` e `"altura "` → "Esta roupa já tem uma medida chamada altura." no índice da segunda.
  - Editar `blusa` para nome "Camisa", trocando `tm_manga` para "Tamanho da manga", sem mandar `busto`, e com uma medida nova
    "Ombro": peça `blusa` com nome "Camisa" e grupo `blusa`; `busto` continua; `tm_manga` com o nome novo; "Ombro" no fim com chave nova.
  - Editar `vestido` mantendo o nome "Vestido" não dá erro de nome repetido; o `so: "menina"` continua.
  - Editar `calca` acrescentando "Barra": o grupo `calca_short_saia` ganha "Barra" (vale para short e saia).
  - Editar com medida existente em branco → "Toda medida que já existe precisa de um nome."; editar id `"nao-existe"` → "Esta roupa não foi encontrada.".
  - `juntarDesconhecidas`: (a) grupo `x12345` só no original → volta; (b) peça `x12345` em `original.pecas` → volta em `pecas`;
    (c) grupo `blusa` à vista com `{ombro9: 40}` desconhecido no original e `{busto: 50}` lido → `{ombro9: 40, busto: 50}`;
    (d) mesmo caso com `blusa` escondido → sem `ombro9`; (e) nada desconhecido → resultado igual a `lidas` (incl. `{}` → `{}`);
    (f) `busto` conhecido apagado pela tela (não está em `lidas`) NÃO volta do original.

- [ ] **Passo 2:** rodar `node ferramentas/testar-roupas.mjs` → falha (módulo não existe).
- [ ] **Passo 3:** escrever `src/js/roupas.js` com as funções acima (código aleatório com `crypto.getRandomValues`, que existe
  no Node e no WebView2).
- [ ] **Passo 4:** rodar de novo → "todos os cenários passaram". Estragar de propósito 3 regras numa cópia (ex.: medida existente
  pode sumir no editar; `juntarDesconhecidas` devolve chave de grupo escondido; nome repetido com acento passa) e conferir que o
  teste acusa cada uma. Desfazer.

### Task 2 (Tarefa 2): coluna `atelie.roupas` no banco + checagens de RLS

**Arquivos:**
- Criar: `supabase/migrations/<versão>_roupas_do_atelie.sql` (a versão é a que o conector devolver em `list_migrations`)
- Modificar: `supabase/testes/testar_rls.sql` (bloco novo logo depois do bloco "Etapa 8", antes do resultado final)

- [ ] **Passo 1:** escrever a migração: `alter table public.atelie add column roupas jsonb check (roupas is null or
  (jsonb_typeof(roupas) = 'object' and char_length(roupas::text) <= 20000));` + `comment on column` explicando o formato
  (copiar o bloco "Formato da coluna" acima) e que `null` = as 5 roupas do programa. Comentário no topo como nas outras
  migrações (só acrescenta; versões antigas não pedem a coluna; cópia de segurança já leva por `to_jsonb`).
- [ ] **Passo 2:** acrescentar ao `testar_rls.sql` (como conta A e depois B, no estilo `r := r || case when …`): A grava
  `roupas` por upsert só com essa coluna e o `nome` do ateliê continua o mesmo; `roupas = '[]'` é recusado (check); `roupas`
  com mais de 20000 letras é recusado; B não altera `roupas` de A (0 linhas).
- [ ] **Passo 3:** aplicar com `apply_migration` (project_id `hwfjggjlzdkfdhdujhxt`, nome `roupas_do_atelie`); conferir com
  `list_tables`/SQL que a coluna existe e que a linha real de `atelie` (se houver) ficou com `roupas` nulo e o resto igual.
- [ ] **Passo 4:** rodar o `testar_rls.sql` INTEIRO pelo `execute_sql` (ele desfaz tudo no fim) → "Total: N OK e 0 FALHOU",
  com N = 137 + as checagens novas. Conferir contagens reais (maes, criancas, pedidos, pagamentos) iguais antes e depois.

### Task 3 (Tarefa 3): ficha e leitura desenhadas a partir da lista

**Arquivos:**
- Modificar: `src/js/medidas.js` (sai `BLOCOS`/`PECAS`/`tituloDoBloco`; entra a lista)
- Modificar: `src/js/main.js` (carregar no login, esquecer ao sair, perto de `iniciarCopias()`/`resetarConta()`)
- Modificar: `src/js/clientes.js` (`abrirFormMae` e `abrirFormCrianca` chamam `carregarRoupas().catch(...)`, sem esperar)
- Modificar: `src/js/producao.js` (`verMedidas`) e `src/js/impressao.js` (antes de `montarLeitura`): `await carregarRoupas().catch(() => {})`

**Interfaces:**
- Consome: Tarefa 1 (`lerLista`, `gruposEmOrdem`, `tituloDoGrupo`, `juntarDesconhecidas`).
- Produz, em `medidas.js`:
  - `carregarRoupas() → Promise<void>`: já carregada → resolve na hora; em andamento → a mesma promessa; falhou → rejeita e
    a próxima chamada tenta de novo. Lê `atelie.roupas` (`maybeSingle`, por `esperar`) e redesenha todas as fichas.
  - `esquecerRoupas()`: volta ao padrão, marca como não carregada e redesenha as fichas.
  - `listaDeRoupas() → lista` (a atual, para as janelas da Tarefa 4).
  - `salvarRoupa(roupa) → Promise<{ lista } | { erro, campo }>`: lê `atelie.roupas` do banco NA HORA; se a leitura falhar, lança
    (não grava); aplica `aplicarRoupa` nessa cópia; com erro de validação devolve `{ erro, campo }`; senão grava por
    `upsert({ roupas }, { onConflict: "user_id" }).select("roupas").single()`, troca a lista atual, marca como carregada,
    redesenha as fichas e devolve `{ lista }`.
  - `montarFichaDeMedidas` e `montarLeitura`: mesmas assinaturas e mesmos métodos de hoje (`mostrarPara`, `limpar`,
    `preencher`, `ler`, `blocosEscondidosComDados`).

- [ ] **Passo 1:** `medidas.js`: a ficha guarda cada ficha montada num `Set` do módulo e tem um `desenhar()` interno que
  remonta caixinhas e blocos a partir da lista. Antes de remontar, guarda o estado CRU (ids marcados e o texto de cada campo
  por `"grupo.chave"`, do jeito que está); depois, cada caixinha/campo recebe o estado cru se existia antes, senão o valor do
  `original` (as medidas passadas ao último `preencher`). Isso cobre a lista que chega depois do formulário aberto.
- [ ] **Passo 2:** o rótulo "Quais peças?" vira "Tipo de roupas". `ler()` termina com `juntarDesconhecidas(original, medidas,
  lista, gruposÀVista)`. `blocosEscondidosComDados()` e `montarLeitura()` usam a lista e `tituloDoGrupo`. Enter nas medidas
  continua igual.
- [ ] **Passo 3:** ligar `carregarRoupas`/`esquecerRoupas` em `main.js`, `clientes.js`, `producao.js` e `impressao.js` como
  listado em "Arquivos" (falha na carga = `console.warn`, a tela segue com a lista que tem).
- [ ] **Passo 4:** `node ferramentas/testar-roupas.mjs` continua passando.
- [ ] **Passo 5:** conferir na tela, no painel de navegador com um Supabase de mentira descartável na scratchpad (servir
  `src/` + `vendor/supabase.js` falso com login já feito e dados na memória), sob a CSP real: ficha da criança (menina e
  menino) e da cliente iguais às de hoje com o título novo; salvar sem mudar nada grava o mesmo `medidas`; "Ver medidas" e a
  ficha impressa iguais; com `atelie.roupas` contendo uma roupa extra e uma cliente com medida nela: a caixinha aparece marcada
  com o valor; com a carga da lista falhando, salvar essa cliente mantém a medida (ponto de atenção 1); com a carga atrasada 3 s
  e o formulário já aberto, os campos aparecem preenchidos (ponto 2); 0 erros no console.
- [ ] **Passo 6 (parada):** relatório ao Johan: o que mudou, como testar (`npm run tauri dev`, fechar antes a instância antiga),
  o que não foi visto no app real. Esperar o ok.

## Etapa B (o Johan testa ao fim: criar e editar)

### Task 4 (Tarefa 4): botões e janelas Criar/Editar

**Arquivos:**
- Criar: `src/js/janela-roupa.js`
- Modificar: `src/js/medidas.js` (os dois botões na ficha), `src/styles.css` (só o necessário, com tokens do DESIGN.md)

**Interfaces:**
- Consome: `abrirJanela(nome, montar)` de `janela.js`; `marcarCampo` de `formulario.js`; `h`/`icone` de `dom.js`;
  `listaDeRoupas`/`salvarRoupa` da Tarefa 3 (passados como argumento, para não haver import circular).
- Produz: `abrirCriarRoupa(salvar)` e `abrirEditarRoupa(lista, salvar)`.

- [ ] **Passo 1:** na ficha, depois das caixinhas e na mesma linha (`.opcoes`), dois botões `type="button"`, discretos e
  pequenos: ícone `i-mais` + "Criar" e ícone `i-editar` + "Editar". Valem nas duas fichas (criança e cliente).
- [ ] **Passo 2:** `abrirCriarRoupa`: janela "Nova roupa" com um `<form novalidate>`: campo "Nome da roupa" (maxlength 40),
  grupo "Medidas" com 1 linha vazia, cada linha nova com o botão ✕ (`aria-label` "Tirar esta medida"), botão "+ Adicionar
  medida" (foca a linha criada), frase "Em centímetros, como as outras medidas.", caixa de erro, "Salvar" (submit) e "Voltar"
  (fecha). Salvar: desativa o formulário e mostra "Salvando…"; `{ erro, campo }` → `marcarCampo` no campo certo e foco nele;
  erro de internet → frase na caixa de erro e reativa; sucesso → fecha.
- [ ] **Passo 3:** `abrirEditarRoupa`: janela "Editar roupa" com "Qual roupa?" e um botão por peça, na ordem da lista. Ao
  escolher, o conteúdo da MESMA janela vira o formulário do Passo 2 preenchido: medidas existentes sem ✕; peça cujo grupo é
  dividido mostra "Estas medidas também valem para {outras peças}: mudar aqui muda nas {N}." (nomes da lista, ex.: "Short e Saia",
  "três"); foco no nome.
- [ ] **Passo 4:** conferir no painel (mesmo Supabase de mentira): criar com nome repetido, sem medida, medida repetida (campo
  certo marcado); criar "Teste" → caixinha nova nas duas fichas, também na de menino; editar Blusa (renomear medida, acrescentar
  uma) → cliente com Blusa continua com os números; editar Calça → aviso das três e título "Calça / Short" atualizado; criar e
  editar com o cadastro pela metade, inclusive "abc" num campo (ponto 3); Esc fecha; leitura do banco falhando no salvar →
  erro, nada gravado; claro e escuro; 960 px; 0 erros no console.

### Task 5 (Tarefa 5): documentação e entrega

**Arquivos:**
- Modificar: `README.md` (seção de Clientes: tipos de roupas, regras do editar, a coluna, o aviso das versões antigas, o teste novo
  e o novo total do `testar_rls.sql`), `DESIGN.md` (os dois botões e a janela), `PLANO.md` (só se citar as 5 peças fixas)

- [ ] **Passo 1:** escrever as três atualizações.
- [ ] **Passo 2:** rodar `node ferramentas/testar-roupas.mjs` e `node ferramentas/testar-atualizacao-sozinha.mjs` → os dois passam.
- [ ] **Passo 3 (parada):** relatório ao Johan com como testar no app real, escolhas minhas, o que não foi visto, e o aviso: só
  usar roupa criada com dados de verdade depois de publicar a versão nova (`ferramentas/publicar-versao.ps1`, árvore limpa,
  então antes ele pede o commit). Esperar o ok; commit só quando ele pedir.

## Etapa C (remover roupa e medida; o Johan testa ao fim)

Spec: o "Adendo" no fim de `docs/superpowers/specs/2026-12-15-tipos-de-roupa-design.md`.

### Task 6 (Tarefa 6): contas de esconder (roupas.js)

**Arquivos:** modificar `src/js/roupas.js`, `ferramentas/testar-roupas.mjs`.

**Interfaces (Produz):** `pecasVisiveis(lista)`, `medidasVisiveis(lista, grupo)` → `[[código, nome]]`; `gruposEmOrdem` e `tituloDoGrupo` só olham peças à vista;
`aplicarRoupa(lista, roupa)` aceita `roupa.remover: [códigos de medida]` (esconde; erro se ficar sem medida à vista);
`ocultarRoupa(lista, id) → { lista } | { erro }` ("Não dá para remover a última roupa." / "Esta roupa não foi encontrada.");
`juntarDesconhecidas` e `temForaDaTela(original, lista, grupo)` tratam escondido como desconhecido; `temDesconhecidas` e `temMedidasDesconhecidas` NÃO contam escondido;
`pedidosQueUsam(pedidos, idsDePecas) → [{ quem, produto }]` (pedidos como vêm do banco: `{ produto, crianca_id, criancas: {nome, medidas}|null, maes: {nome, medidas} }`).

- [ ] Testes primeiro (RED), depois o código (GREEN); a suíte inteira fica verde.

### Task 7 (Tarefa 7): ficha e leitura só com o que está à vista; remover e trava (medidas.js)

**Arquivos:** modificar `src/js/medidas.js`.
**Interfaces (Produz):** `removerRoupa(id) → { lista } | { erro }`; `quemUsaRoupa(idsDePecas) → Promise<[{quem, produto}]>` (lança o erro de internet); `salvarRoupa` e `removerRoupa` conferem a trava ao gravar.

- [ ] A ficha, a leitura e o aviso do "Apagar medidas?" usam só o que está à vista; conferir no painel.

### Task 8 (Tarefa 8): janela (janela-roupa.js), docs e parada

**Arquivos:** modificar `src/js/janela-roupa.js`, `src/styles.css` (se preciso), `README.md`, `DESIGN.md`, `PLANO.md`.
**Interfaces:** `abrirEditarRoupa(lista, acoes)` com `acoes = { salvar, remover, quemUsa }`.

- [ ] ✕ nas medidas que já existem (confirma; vale ao Salvar), botão vermelho "Remover roupa" (confere a trava; bloqueada mostra os pedidos; senão confirma), conferir no painel, atualizar docs, parar para o Johan testar.
