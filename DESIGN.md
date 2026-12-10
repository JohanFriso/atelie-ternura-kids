---
name: Ateliê Ternura Kids
description: Programa de Windows do ateliê de vestidos infantis (retrato do visual da versão 0.2.3, antes do redesign)
colors:
  papel: "#FFF9F4"
  superficie: "#FFFFFF"
  superficie-suave: "#FBF0EB"
  linha: "#EBDCD3"
  borda-campo: "#9C867E"
  tinta: "#3B2A26"
  tinta-suave: "#6B544D"
  bloqueado: "#E4DFDC"
  rosa: "#F49DC0"
  rosa-claro: "#FDE6EE"
  lilas: "#CA98E2"
  menta: "#95F4DB"
  menta-claro: "#DDF7EF"
  lima: "#BBE173"
  primaria: "#B83A72"
  primaria-hover: "#9E2F61"
  primaria-forte: "#832551"
  sobre-primaria: "#FFFFFF"
  ok-texto: "#1C6650"
  aviso-fundo: "#FBEFC9"
  aviso-texto: "#7A5200"
  erro-fundo: "#FDE4E0"
  erro-texto: "#A32B1E"
  erro: "#C0392B"
  papel-escuro: "#1E1512"
  superficie-escuro: "#382A26"
  superficie-suave-escuro: "#2B201C"
  linha-escuro: "#4F3E38"
  borda-campo-escuro: "#A58F87"
  tinta-escuro: "#F7EAE4"
  tinta-suave-escuro: "#D2BDB5"
  rosa-claro-escuro: "#4D2B3C"
  primaria-escuro: "#F28DB6"
  primaria-hover-escuro: "#F8A9C8"
  primaria-forte-escuro: "#FFC4DB"
  sobre-primaria-escuro: "#2B1420"
typography:
  display:
    fontFamily: "Fredoka Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 600
    lineHeight: 1.1
  headline:
    fontFamily: "Fredoka Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "2.375rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Fredoka Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Figtree Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Figtree Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.7
rounded:
  campo: "0.75rem"
  cartao: "1.25rem"
  pilula: "999px"
spacing:
  esp-1: "0.25rem"
  esp-2: "0.5rem"
  esp-3: "0.75rem"
  esp-4: "1rem"
  esp-5: "1.5rem"
  esp-6: "2rem"
  esp-7: "3rem"
  esp-8: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.primaria}"
    textColor: "{colors.sobre-primaria}"
    rounded: "{rounded.campo}"
    padding: "0 1.5rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.primaria-hover}"
  button-outline:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.primaria}"
    rounded: "{rounded.campo}"
    height: "3rem"
  button-outline-hover:
    backgroundColor: "{colors.rosa-claro}"
    textColor: "{colors.primaria-forte}"
  button-danger:
    backgroundColor: "{colors.erro}"
    textColor: "#FFFFFF"
    rounded: "{rounded.campo}"
    height: "3rem"
  input:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.campo}"
    padding: "0 1rem"
    height: "3rem"
  card:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.cartao}"
    padding: "1.5rem"
  chip:
    backgroundColor: "{colors.superficie-suave}"
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.pilula}"
    typography: "{typography.label}"
  nav-tab-active:
    backgroundColor: "{colors.rosa-claro}"
    textColor: "{colors.primaria-forte}"
    rounded: "{rounded.pilula}"
    height: "2.75rem"
---

# Design System: Ateliê Ternura Kids

## Direção nova (redesign, em construção)

> Escrita na Etapa 2 do redesign (10/12/2026). Esta seção manda; o resto do arquivo, abaixo, ainda é o retrato da 0.2.3 e será reescrito a partir do programa pronto no fim da Etapa 4 (a regra do Impeccable é documentar o que foi construído, não o que se pretendia).

**Frase-guia: "O caderno do ateliê", posto na mesa de doces.** O programa é a mesa de doces de uma festa infantil: cada área de trabalho é uma *bandeja* da sua cor pastel, cada pedido é uma *forminha* branca pousada nela, e o marrom-brigadeiro da paleta é a tinta. Continua um programa de trabalho (modo *Operate*): a pessoa precisa saber onde está tudo antes de reparar no enfeite. O mundo entra só por quatro portas: cor, letra, densidade e um gesto próprio (o poá e o cartão que pousa na bandeja nova).

- **Paleta (fixada no pedido do redesign).** Rosa `#F49DC0`, menta `#95F4DB`, pistache `#BBE073`, amarelo manteiga `#FFF7C4`, marrom `#885F32` e o lilás `#CA98E2`. *Escolha minha:* o lilás é o das próprias letras da logo (medido em 2026), em vez de inventar outra lavanda: fica em harmonia com a logo que aparece ao lado dele e passa no contraste (texto cacau sobre ele: 5,9:1). Pastel nunca é cor de texto; texto sempre ≥ 4,5:1 nos dois temas (conferido por script).
- **Chão.** Claro: manteiga bem clarinho (`#FFFAEC`) com "confeitos" (orbes pastel parados, feitos com gradiente radial, sem blur, que pesa no PC simples) e um poá bem fraco. Escuro: "festa à noite", cacau-ameixa (`#1C1418`), os mesmos confeitos com brilho baixo. Tudo isso só na tela (`@media screen`): o papel impresso continua branco e igual.
- **Bandejas.** As colunas da Produção, os indicadores de Vendas e os blocos de Minha conta ganham fundo tingido da sua cor (lilás = Aprovado, rosa = Em produção, pistache = Finalizado, menta = Entregue).
- **Profundidade.** Três níveis de sombra quente (marrom/rosa, com deslocamento e desfoque, nunca halo sem deslocamento): repouso, elevado (passar o mouse, cartão que viaja) e flutuante (janelas).
- **Letras.** Fredoka (títulos e números) e Figtree (texto), as mesmas de antes: *Rencana não está no projeto*, e a Fredoka já é a alternativa livre (OFL) mais próxima dela, redonda e brincalhona. *Intro Script não está no projeto* (é paga): no lugar dela, **Style Script** (OFL, Google Fonts), só como enfeite grande na Entrada, nunca em texto de leitura.
- **Movimento.** Deslizes de 450 ms mantidos (marcador das abas, círculo do tema, cartões do quadro: pedido do Johan). Interações pequenas curtas: aperto 140 ms (scale .97), passar o mouse 160–200 ms, entrada de tela 240 ms com escalonamento de 30 ms, janelas 220 ms. Curvas: `ease-out` forte para o que entra, `ease-in-out` para o que muda de lugar; nunca `ease-in`, nunca `transition: all`. Só `transform` e `opacity` no que se mexe.
- **Gravando.** O cartão do pedido mostra "salvando" (botão com rodinha, cartão `aria-busy`) enquanto o banco responde. Os cliques extras durante a gravação continuam recusados de propósito: é a proteção que impede gravar a mesma mudança duas vezes.

> **Retrato do visual da versão 0.2.3**, guardado antes do redesign (branch `redesign-visual`, 10/12/2026). A Etapa 2 do redesign escreve a direção nova por cima deste arquivo; o histórico do git guarda esta versão. Os valores vivem em `src/styles.css` como variáveis com nome (por exemplo `var(--primaria)`): as telas usam só os nomes, nunca um valor solto. Os tokens com `-escuro` no topo são os do tema escuro. Para ver tudo junto, abra `design/guia-visual.html` no navegador (só o tema claro).

## Overview

**Creative North Star: "O caderno do ateliê"**

Organizado como o caderno de pedidos de uma costureira: folhas creme, letra cacau, tudo escrito em palavras e nada gritando. As superfícies são chapadas e separadas por bordas finas, quase sem sombra; a hierarquia vem do tamanho e do peso das letras, não de efeito. A cor da marca aparece como as fitinhas coloridas que separam as partes do caderno: o cabeçalho de cada etapa, o marcador de cada indicador, a bolinha das iniciais.

Acolhedor e limpo, para quem não é de tecnologia. A base é papel creme, branco e cacau (um marrom bem escuro e quente, nunca preto). As cores da logo (rosa, lilás, menta e lima) entram em pontos pequenos: etapas do quadro, marcadores, bolinhas com iniciais. Nunca como fundo grande. Assim a tela fica calma e a marca aparece sem cansar.

Regras de tom:
- Botões e letras grandes; palavra em vez de símbolo (todo ícone vem com texto, menos o seletor de tema e a setinha de minimizar do cartão, que o Johan pediu só com ícone).
- Estado nunca só com cor: "Atrasado", "Pago", "Entrega hoje" sempre escritos.
- Fora do programa: gradientes, emojis, fotos de banco de imagens e janelas que aparecem sozinhas.
- Dois temas, claro e escuro (o escuro foi pedido pelo Johan na Etapa 9; veja a seção **Tema escuro**). O claro é o padrão, e o programa não segue o tema do Windows: ela escolhe num botão da barra do topo.
- A única "decoração" é a **costura**: um tracejado rosa embaixo da barra do topo e acima das ações do cartão de pedido. Lembra a linha do carretel da logo.

**Key Characteristics:**
- Base neutra quente (creme, branco e cacau), nunca preto puro nem branco frio como fundo da janela.
- Cores da marca só em pontos pequenos: cabeçalhos das etapas, marcadores, bolinhas de iniciais.
- Superfícies chapadas, bordas de 1 px, uma única sombra (a da janela de confirmação).
- Estado sempre escrito em palavra, nunca só com cor.
- A costura (tracejado rosa) é a única decoração.

### Referências olhadas

- **Petit Cherie** e **Bonpoint** (lojas de roupa infantil): serviram só para a sensação (calma, muito espaço, letras suaves). Nada foi copiado.
- **Actana** (sistema de gestão para lojas de artesanato): software do mesmo tipo; serviu como exemplo do que evitar.
- Não deu para ver: *Gestão Arteira Pro* (não achei o site), *Meu Ateliê Pro* (a página no Hotmart não mostra as telas) e *Elo7* (fora do ar).
- O conector de referências da UXKIN não estava ligado, então a direção **não** se apoia em exemplos dele.

### Em aberto

- **Ícone do programa** (barra de tarefas e instalador): hoje são os ícones provisórios do Tauri. A logo inteira não se lê em 32 px; opções: o rosto da menina ou o "T" rosa. Decidir na Etapa 12 (instalador).
- **Tamanho inicial da janela:** hoje 1200 × 760 (mínimo 960 × 600). Num PC de 1366 × 768 a altura de 760 não cabe com a barra de tarefas do Windows. A sua tela é 1366 × 768 (vista nas capturas) e a janela foi usada maximizada. A resolução do PC da sua mãe ainda não se sabe. Opções: abrir já maximizada (uma linha no `tauri.conf.json`) ou diminuir a altura inicial; falta decidir.
- **Barra de título do Windows:** é a barra do próprio Windows. Ela acompanha o tema escolhido no seletor da barra do topo: o programa pede ao Windows, pelo Tauri (`setTheme`, com a permissão `core:window:allow-set-theme`), a barra clara ou escura. O `"theme": "Light"` do `tauri.conf.json` continua sendo o tema de partida da janela (antes de o JavaScript rodar), por isso quem escolheu o escuro pode ver a barra clara por um instante ao abrir; isso ainda não foi conferido no programa de verdade (se incomodar, dá para guardar o tema também do lado do Rust e abrir a janela já escura). Antes do tema escuro a janela ficava fixada no claro, porque com o Windows em modo escuro a barra aparecia preta. Uma barra própria (rosa, com a logo e as abas na mesma linha, ganhando uns 30 px de altura para as telas) é possível, mas exige desenhar e manter os botões de minimizar, maximizar e fechar e a área de arrastar. Só fazer se a barra do Windows não agradar.
- **Impressão** (recibo, ficha do pedido e relatório, seção "Papel impresso"): o visual está pronto e foi conferido em PDF gerado pelo mesmo motor de navegador do programa; o botão Imprimir do cartão de pedido, que tinha ficado de fora da Etapa 7, veio junto. Falta ver a janela de impressão do Windows **dentro do programa de verdade** (o "Salvar como PDF" e uma impressora de papel), que só o Johan consegue testar.

## Colors

Cacau e creme como base, com o rosa fundo da ação e quatro cores claras da logo marcando as etapas.

**Base neutra**

| Nome | Valor | Uso |
| --- | --- | --- |
| `papel` | `#FFF9F4` | fundo da janela |
| `superficie` | `#FFFFFF` | cartões, barra do topo, campos |
| `superficie-suave` | `#FBF0EB` | colunas do quadro, cabeçalho de tabela, áreas recuadas |
| `linha` | `#EBDCD3` | divisórias e bordas de cartões (só enfeite) |
| `borda-campo` | `#9C867E` | borda de campos e botões de contorno (3,4:1 sobre branco) |
| `tinta` | `#3B2A26` | texto principal (13,6:1 sobre branco) |
| `tinta-suave` | `#6B544D` | texto secundário (7:1 sobre branco) |
| `bloqueado` | `#E4DFDC` | fundo do botão "ainda não liberado" (cinza); o texto dele é `tinta-suave` (5,3:1) |

**Marca** (medidas nas letras da logo original, em 4000 px)

| Nome | Valor | Uso |
| --- | --- | --- |
| `rosa` | `#F49DC0` | etapa Em Produção, costura, marcadores |
| `lilas` | `#CA98E2` | etapa Aprovados |
| `lima` | `#BBE173` | etapa Finalizado |
| `menta` | `#95F4DB` | etapa Entregue |
| `rosa-claro` | `#FDE6EE` | aba ativa, mouse sobre botão de contorno |
| `menta-claro` | `#DDF7EF` | fundo do selo "ok" |

O texto `tinta` sobre qualquer uma das quatro passa de 5,8:1. O marrom da logo (`#8D6234`) fica só na logo; o texto do programa usa `tinta`.

**Ação**

| Nome | Valor | Uso |
| --- | --- | --- |
| `primaria` | `#B83A72` | botão principal e links (texto branco: 5,4:1) |
| `primaria-hover` | `#9E2F61` | mouse sobre o botão principal |
| `primaria-forte` | `#832551` | texto sobre `rosa-claro` e anel de foco |

Por quê: o rosa da logo é claro demais para texto branco. A ação usa o mesmo tom, só mais fundo.

**Estados** (sempre com texto)

| Estado | Fundo / texto | Aparece em |
| --- | --- | --- |
| ok | `#DDF7EF` / `#1C6650` | No prazo, Pago, Ativa |
| aviso | `#FBEFC9` / `#7A5200` | Entrega hoje |
| erro | `#FDE4E0` / `#A32B1E` | Atrasado, Cancelada, mensagens de erro |
| perigo | `#C0392B` (com o mouse em cima, `#A32B1E`) | só o botão que confirma apagar ou cancelar; o texto é sempre branco, nos dois temas |

Todos os pares de texto e fundo conferidos passam de 4,5:1, nos dois temas (checagem por script).

### Tema escuro

Pedido do Johan na rodada de ajustes da Etapa 9. O programa tem **dois temas**: o claro (o padrão, descrito acima) e o escuro. Ela escolhe no seletor de sol e lua, no canto da barra do topo (veja "Barra do topo"); a escolha fica guardada neste computador e o programa **não** segue o tema do Windows. As telas não sabem em que tema estão: usam só os nomes das variáveis, e o bloco `:root[data-tema="escuro"]` do `styles.css` troca os valores.

Direção: o mesmo cacau quente da base clara, virado do avesso, nunca preto puro. A janela é o mais escuro; quanto mais perto de quem olha, mais clara a superfície (janela, depois colunas e áreas recuadas, depois cartões, barra do topo e campos). A profundidade continua vindo de bordas finas, não de sombra. As cores da marca seguem em pontos pequenos. A cor de ação, que no claro é um rosa fundo com texto branco, vira um **rosa claro** com texto cacau escuro; links, botão de contorno e anel de foco seguem a mesma ideia.

| Nome | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `papel` | `#FFF9F4` | `#1E1512` | fundo da janela |
| `superficie` | `#FFFFFF` | `#382A26` | cartões, barra do topo, campos |
| `superficie-suave` | `#FBF0EB` | `#2B201C` | colunas do quadro, cabeçalho de tabela, áreas recuadas |
| `linha` | `#EBDCD3` | `#4F3E38` | divisórias e bordas de cartões |
| `borda-campo` | `#9C867E` | `#A58F87` | borda de campos e botões de contorno |
| `tinta` | `#3B2A26` | `#F7EAE4` | texto principal |
| `tinta-suave` | `#6B544D` | `#D2BDB5` | texto secundário |
| `bloqueado` | `#E4DFDC` | `#4A4442` | fundo do botão "ainda não liberado" (cinza; texto `tinta-suave`, 5,3:1 nos dois temas) |
| `rosa-claro` | `#FDE6EE` | `#4D2B3C` | aba ativa, mouse sobre botão de contorno, opção marcada |
| `primaria` | `#B83A72` | `#F28DB6` | botão principal e links |
| `primaria-hover` | `#9E2F61` | `#F8A9C8` | mouse sobre o botão principal |
| `primaria-forte` | `#832551` | `#FFC4DB` | texto sobre `rosa-claro` e anel de foco |
| `sobre-primaria` | `#FFFFFF` | `#2B1420` | texto do botão principal |
| ok (fundo / texto) | `#DDF7EF` / `#1C6650` | `#1F3B32` / `#9DE5CB` | No prazo, Pago, Ativa |
| aviso (fundo / texto) | `#FBEFC9` / `#7A5200` | `#40351A` / `#F3D88F` | Entrega hoje |
| erro (fundo / texto) | `#FDE4E0` / `#A32B1E` | `#482320` / `#FFB8AC` | Atrasado, Cancelada, mensagens de erro |
| `erro-borda` | `#C0392B` | `#FF7A6A` | borda do campo com erro |
| `cortina` | cacau a 50% | preto a 60% | fundo escurecido atrás das janelas |

**Iguais nos dois temas:** as quatro cores da marca (rosa, lilás, lima e menta) e o `menta-claro`; o vermelho do botão de perigo (`erro`, com texto branco) e o `erro-hover`; `tinta-sobre-marca` (`#3B2A26`, o cacau do texto sobre as cores da marca: bolinhas de iniciais e títulos das colunas); `papel-recibo` (`#FFFFFF`, o papel branco do recibo e do quadro da logo, que mostram o que sai impresso e por isso não escurecem).

**Contraste** (medido por script, nos dois temas): todo texto passa de 4,5:1, e toda borda de campo e anel de foco passa de 3:1. No escuro: texto sobre cartão 11,7:1; texto secundário sobre cartão 7,7:1; link sobre cartão 6,1:1; texto do botão principal 7,6:1; borda de campo sobre cartão 4,5:1; borda de campo com erro sobre cartão 5,4:1.

Outros detalhes do escuro:
- O navegador da janela escurece também o que não é nosso (`color-scheme: dark`): o calendário dos campos de data, a lista de escolha e a barra de rolagem.
- A logo do programa (barra do topo e tela de Entrada) tem contornos marrons e cabelo preto, que sumiriam no fundo escuro: no escuro ela ganha uma plaquinha creme (`#FFF9F4`, cantos de 12 px) atrás. O quadro da logo da tela Minha conta fica branco nos dois temas.
- A barra de título do Windows acompanha o tema (veja "Em aberto").
- O recibo, a ficha do pedido e o relatório saem sempre no tema claro, em papel branco (veja "Papel impresso"). O bloco do tema escuro do `styles.css` vale só `@media screen`, então no papel valem os valores do claro.

### Named Rules

**The Ponto Pequeno Rule.** As cores da marca (rosa, lilás, lima e menta) nunca são fundo grande nem cor de texto: aparecem em faixas, marcadores e bolinhas.

**The Palavra Antes da Cor Rule.** Nenhum estado depende só da cor: "Atrasado", "Pago", "Cancelada" sempre escritos.

## Typography

**Display Font:** Fredoka Variable (com Segoe UI)
**Body Font:** Figtree Variable (com Segoe UI)

**Character:** letras redondas como as da logo nos títulos e números soltos; uma sem serifa clara e calorosa para ler, preencher e conferir valores.

- **Fredoka** (peso 600): títulos e números grandes dos indicadores. É redonda, como as letras da logo.
- **Figtree** (400, 600 e 700): texto, botões, campos, tabelas e valores em reais.
- Os arquivos ficam em `src/fonts/` (com as licenças OFL). Nada é baixado da internet.
- Escala: **14** (selos e legendas, o mínimo) · **17** (texto, campos e botões: o tamanho base) · **20** (destaque, nome no cartão) · **24** · **30** · **38** (título da página) · **44** (números dos indicadores). Linha de 1,55 no texto e 1,2 nos títulos.
- Valores em dinheiro usam Figtree com `tabular-nums`: conferido na prévia, "1111", "0000" e "8888" ficam com a mesma largura, então as casas alinham em coluna. A Fredoka **não** tem esse recurso, por isso só aparece em número solto (indicadores), nunca em coluna.
- Acentos (ã, é, ç, ê, õ e as maiúsculas) conferidos nas duas fontes.

**The Coluna Alinhada Rule.** Dinheiro em coluna é sempre Figtree com `tabular-nums`; a Fredoka só aparece em número solto.

## Layout

- Espaços em múltiplos de 4 px: 4, 8, 12, 16, 24, 32, 48, 64 (`--esp-1` a `--esp-8`).
- A barra do topo e todas as telas usam a mesma largura máxima, 1440 px, centralizada. Assim a logo e o título ficam alinhados em qualquer tela, e o quadro de produção ganha ar numa janela larga. Formulários usam uma coluna mais estreita dentro dessa largura.
- Pontos de quebra usados: 1279 px (indicadores de Vendas viram 3 + 2), 1099 px (quadro de Produção vira 2 colunas por linha e o nome do ateliê sai da barra), 820 px de altura (tela de Entrada mais justa) e 599 px (campos lado a lado viram um embaixo do outro).

### Telas (propostas aprovadas na época)

- **Navegação em barra no topo**, e não em menu lateral: sobra largura para o quadro de produção.
- **Nomes curtos nas abas:** *Vendas* (o "Dashboard & Vendas" do plano), *Produção* (o "Controle de Produção"), *Clientes* e *Minha conta*. "Novo pedido" é o botão principal da tela Produção.
- **Indicadores em uma faixa só**, com 5 células (a prévia tinha 4; o Materiais veio a pedido do Johan), e não em cartões soltos.
- Telas de exemplo na prévia: Entrada, Produção, Vendas e a janela de confirmação. As telas de Clientes (lista, ficha da cliente, formulários da cliente e da criança) foram desenhadas direto no programa (Etapa 6), com os mesmos componentes; não estão na prévia. O mesmo vale, na Etapa 7, para o formulário Novo pedido, o editor de materiais, as janelas "Medidas de…" e "Materiais de…" e o histórico de pedidos da ficha da cliente. Na Etapa 8, a tela Minha conta (identidade do ateliê e quadro da logo); na Etapa 10, o cartão "Cópia de segurança" dela e a faixa de aviso do alto das telas. O quadro de Produção e o cartão de pedido seguem a prévia aprovada, com as diferenças listadas nos componentes acima. A tela Vendas (Etapa 9, parte A) também segue a prévia, com as diferenças listadas nos componentes: o filtro De/Até, o quinto indicador (Materiais), a frase pequena embaixo de cada indicador, o ordenar e filtrar da tabela, os botões Recibo e Cancelar em cada linha do histórico (com a janela estreita, abaixo de uns 1100 px, ficam um embaixo do outro) e o botão Imprimir relatório ao lado do título da tela (partes B e C). O tema escuro e o seletor de tema, que a prévia não tem, foram desenhados direto no programa.

## Elevation & Depth

Plano e em camadas de tom, sem sombra. A profundidade vem da diferença entre o papel da janela, as áreas recuadas (`superficie-suave`) e os cartões (`superficie`), mais bordas finas de 1 px. No tema escuro vale a mesma escada: quanto mais perto de quem olha, mais clara a superfície.

### Shadow Vocabulary
- **Janela flutuante** (`box-shadow: 0 8px 28px rgba(95, 55, 45, 0.16)`; no escuro `0 8px 28px rgba(0, 0, 0, 0.5)`): só a janela de confirmação e a faixa de atualização, que flutuam sobre o resto.

**The Borda no Lugar da Sombra Rule.** Superfície parada não tem sombra; quem separa é a borda fina.

## Shapes

- Cantos: 12 px (botões e campos), 20 px (cartões e janelas), pílula (selos e abas).
- Bordas finas de 1 px nos cartões; 1,5 px nos campos e opções; 2 px nos botões.
- **A costura:** tracejado rosa (10 px de traço, 8 px de vão, 3 px de altura) embaixo da barra do topo; tracejado de 2 px acima das ações do cartão de pedido e nos papéis impressos. Lembra a linha do carretel da logo.

## Components

- **Botões:** principal (rosa-escuro com texto branco; no tema escuro, rosa claro com texto cacau; 48 px de altura), contorno, discreto (só texto), perigo (vermelho, só dentro da confirmação) e pequeno (44 px, usado nos cartões). Desativado = metade da opacidade. **Ainda não liberado** (cinza): o botão que só vale depois de a pessoa fazer algo antes (hoje, o "Sim, excluir tudo" até digitar "confirmar"). Fundo `bloqueado` (um cinza, `#E4DFDC` no claro e `#4A4442` no escuro) e texto `tinta-suave` (5,3:1 nos dois temas), sem mudar de cor ao passar o mouse; o ponteiro vira "proibido". Diferente do desativado, ele continua clicável de propósito: clicar (ou apertar Enter no campo) antes da hora só mostra, embaixo do campo, a frase que diz o que falta. Marcado com `aria-disabled="true"`, que o leitor de tela lê como "indisponível".
- **Campos:** o rótulo fica sempre visível em cima; 48 px de altura; borda de 1,5 px. Erro = borda vermelha **e** mensagem escrita embaixo.
- **Mensagem fora de um campo** (erro ou aviso): caixa com o ícone de alerta antes da frase. Erro (fundo `erro`): resposta do servidor que não é de um campo só, como "E-mail ou senha incorretos". Aviso (fundo `aviso`): algo que se resolve sozinho, como "Sem internet para confirmar o seu acesso". Sucesso (fundo `ok`, ícone de visto): confirma o que acabou de acontecer, como "Fulana foi excluída."; some sozinho depois de uns 6 segundos (ou antes, se ela trocar de tela). Erro e aviso ficam até serem resolvidos. Quando o erro pode passar sozinho (sem internet, servidor ocupado), a caixa traz o botão "Tentar de novo". Frases curtas, em português simples, sem termo técnico.
- **Tela "Abrindo…":** logo e a frase "Abrindo o programa…" no meio da janela, enquanto o programa confere o login guardado. Só aparece se isso passar de meio segundo (para não piscar) e, depois de 6 segundos, acrescenta "Está demorando? Confira se a internet está ligada."
- **Foco (teclado):** anel de 3 px em `primaria-forte`, bem visível.
- **Selos:** pílula com texto e cor (ok, aviso, erro ou neutro).
- **Bolinha com iniciais:** 40 px, em uma das quatro cores da marca.
- **Barra do topo:** logo e nome à esquerda, 4 abas à direita (a aba atual com fundo `rosa-claro`, que **desliza** de uma aba para a outra: veja "Movimento"), depois delas o **seletor de tema** e, embaixo, a costura. A barra inteira fica **fixa no topo** quando a tela rola (fundo opaco, costura junto; 4,5 rem de altura), e as telas deixam essa altura de folga quando rolam até um aviso. O seletor (Etapa 9, a pedido do Johan) é uma pílula com dois botões redondos de 44 px, sol (tema claro) e lua (tema escuro), só com ícone: é uma das duas exceções à regra "todo ícone vem com texto" (a outra é a setinha de minimizar do cartão de pedido). O nome de cada um está no `aria-label` e no `title`, e o `aria-pressed` diz ao leitor de tela qual está ligado. O que está valendo ganha fundo `rosa-claro` e um anel de 2 px em `primaria` (forma, não só cor); o círculo desliza de um botão para o outro. Em janela abaixo de 1100 px o nome do ateliê escrito ao lado da logo sai da barra (continua para o leitor de tela; a logo já o traz escrito), para as abas e o seletor caberem.
- **Quadro de produção:** 4 colunas (Aprovados, Em Produção, Finalizado, Entregue), cada uma com cabeçalho colorido e a contagem. Em janela abaixo de 1100 px vira 2 por linha; nada fica escondido atrás de rolagem lateral. Cada coluna é alta como a janela (de cima até perto do pé), com ou sem cartões dentro, e as quatro esticam juntas: a faixa inteira é área de soltar o cartão, e não só o nome da coluna (a pedido do Johan; com 2 por linha a altura mínima é de 16 rem). No alto: o título, o resumo e o botão Novo pedido. O resumo diz "5 pedidos em andamento · " seguido do selo vermelho "1 atrasado" quando há atraso, ou do texto "nenhum atrasado" quando não há (pedido já entregue não entra na conta; escolha da Etapa 7, a prévia mostrava o total geral). Sem nenhum pedido no quadro (os arquivados também não contam), o resumo vira o convite "Não há pedidos no quadro. Clique em “Novo pedido”…". Coluna vazia diz "Nenhum pedido aqui."; a Entregue mostra só os 30 mais recentes e avisa isso embaixo. Dentro de cada coluna a ordem é a do prazo (quem entrega primeiro fica no alto); na Entregue, a da data de entrega (o mais recente primeiro).
- **Cartão de pedido**, na ordem do que mais importa: nome da criança, selo de prazo (Entrega hoje / No prazo / Atrasado, calculado sozinho pela data) e a **setinha de minimizar** (veja o item seguinte); **data de entrega** em negrito; mãe em letra pequena, com o botão **Ver medidas** logo abaixo (abre a ficha de medidas da criança numa janela; no pedido da própria cliente, o nome dela fica no lugar do da criança, a linha pequena diz "Pedido da própria cliente" e o Ver medidas abre a ficha dela); a peça e a quantidade; valor total e **Falta pagar** (com o botão "Marcar como quitado", que vira o selo "Pago" quando não falta nada); materiais (abre e fecha, com o total e o botão Editar/Adicionar materiais). Depois da costura: Voltar e Avançar (com palavra, não só seta; o rótulo para leitor de tela diz de quem é o pedido e para onde ele vai) e WhatsApp (só aparece se a cliente tem telefone) e **Excluir** (botão discreto com lixeira, sempre o último; abre a janela de confirmação). Se faltar largura, os botões descem para a linha de baixo em vez de estourar o cartão. O cartão também pode ser **arrastado** com o mouse para qualquer coluna (pula quantas etapas quiser; a coluna de destino ganha um contorno rosa tracejado enquanto o cartão passa por cima, e o cartão arrastado fica meio apagado no lugar de onde saiu). Voltar e Avançar continuam, para quem usa o teclado. Escolhas da Etapa 7 que a prévia não mostrava: **Imprimir fica para a Etapa 9** (junto com o recibo); no cartão **Entregue** não há selo de prazo, a data vira "Entregue dd/mm" e o resto continua igual (valor, falta pagar, materiais), para ainda dar para acertar um pagamento ou um material depois da entrega. No lugar do **Avançar** (que ali não levaria a lugar nenhum), o cartão Entregue tem o botão **Arquivar** (contorno, pequeno, com o ícone de arquivo), que tira o pedido do quadro sem apagar nada. Ele só vale quando não falta pagar: enquanto falta, fica desativado (metade da opacidade) e uma frase pequena embaixo dos botões diz "Para arquivar, marque o pedido como quitado."
- **Setinha de minimizar** (no canto de cima, à direita, de cada cartão de pedido; a pedido do Johan, na 4ª rodada de ajustes da Etapa 9): botão discreto **só com ícone**, um quadrado de 44 px com o chevron do Lucide. Fica depois do selo de prazo, encaixado no recuo do cartão para a primeira linha não crescer. Aponta para **cima** com o cartão aberto (clicar minimiza) e para **baixo** com ele minimizado (clicar expande), e gira meia volta no ritmo do deslize. **Minimizado**, o cartão mostra só o **nome**, o **selo de prazo** e a **data de entrega** (uns 96 px de altura, em vez dos 440 a 490 px do cartão aberto); a mãe, o Ver medidas, a peça, os valores, o Marcar como quitado, os materiais e os botões de baixo (Voltar, Avançar, Arquivar, WhatsApp, Excluir) ficam escondidos até ela expandir. É uma escolha só da tela: não grava no banco. A escolha de cada pedido fica guardada neste computador e vale quando o cartão muda de coluna e quando o programa é aberto de novo; cartão novo começa aberto. É a segunda exceção à regra "todo ícone vem com texto" (a primeira é o seletor de tema): o nome do botão, que não muda, está no `aria-label` ("Detalhes do pedido de Helena"); o `aria-expanded` diz se está aberto; e o `title`, a dica que aparece ao parar o mouse, diz o que o clique faz ("Minimizar o cartão" / "Expandir o cartão"). Com o selo e a setinha na mesma linha, um nome composto pode passar para duas linhas quando o selo é o mais largo ("Entrega hoje"); nome muito comprido quebra em vez de empurrar o selo.
- **Novo pedido** (vista da tela Produção, não está na prévia): um cartão de formulário com as perguntas na ordem em que se fala de um pedido: Cliente (a mãe) e Para quem é o pedido (listas de escolha; a segunda só abre depois da cliente, traz as crianças dela e, por último, "A própria cliente", e só vem já escolhida quando a cliente tem uma criança só), Produto, e numa linha só Quantidade, Valor total (R$) e Valor já pago (R$), com o botão pequeno de contorno "50% do total" embaixo do campo (preenche a metade do valor total, a entrada mais comum; sem valor total, ele avisa em vermelho) e a frase "Falta pagar: R$ X" aparecendo sozinha; depois Forma de pagamento (opções-pílula Pix / Dinheiro, nenhuma já marcada; a opção Cartão foi retirada a pedido do Johan), Prazo de entrega (campo de data do próprio navegador) e Materiais (opcional). No fim, Salvar pedido e Cancelar. Cada erro aparece escrito embaixo do campo e some assim que ela mexe nele. Ao salvar volta ao quadro com a mensagem "Pedido de Fulana criado. Ele está na coluna Aprovados."
- **Materiais** (editor, usado no Novo pedido e na janela "Materiais de Fulana"): uma linha por material (Material e Valor R$, mais o botão Remover), "Nenhum material ainda." quando está vazio, o botão Adicionar material e, embaixo, o "Total de materiais" em negrito, que se refaz a cada tecla. Linha totalmente em branco é ignorada; nome sem valor, valor sem nome ou valor inválido ficam marcados em vermelho com a frase embaixo. Ao remover, o foco vai para a linha vizinha.
- **Janela larga** (`.dialogo--larga`, 40 rem; sobe a rolagem sozinha se não couber): usada para "Medidas de Fulana" (a leitura da ficha, com "Carregando…" e "Tentar de novo" se a internet falhar) e "Materiais de Fulana" (o editor de materiais do pedido, com Salvar e Cancelar).
- **Ficha de medidas** (no cadastro da criança; construída na Etapa 6, direto no programa, não está na prévia). Começa com **Menina / Menino**: duas opções escritas, nenhuma já marcada, sem cor de menina nem de menino (o azul não faz parte da paleta e o rosa já é a cor de Em Produção). A ficha só aparece depois dessa escolha, porque é ela que decide as peças: Vestido e Saia só existem para menina. Vem então "Quais peças?" (as caixinhas-pílula Vestido, Blusa, Calça, Short, Saia) e os blocos de medidas: Vestido, Blusa e Calça/Short/Saia. Cada bloco é um quadro de fundo suave, com os campos em duas colunas e o nome do papel como rótulo ("Circ braço", "Tm manga"); o título do último mostra as peças marcadas ("Calça / Saia"). Medidas em cm com vírgula (52,5), nenhuma obrigatória, de 0,1 a 300 e no máximo 1 casa decimal. No fim, Anotações e a linha "Medidas de dd/mm/aaaa", que é automática (só muda quando alguma medida muda).
- **Leitura da ficha** ("Ver medidas"): a mesma ficha só para ler, sem campos. Um título por bloco e, embaixo, uma grade com o nome da medida em letra pequena e o valor em negrito ("52,5 cm"); só aparecem as medidas preenchidas. Depois, Anotações (as quebras de linha são mantidas) e "Medidas de dd/mm/aaaa". Na ficha da cliente ela fica recolhida dentro do cartão da criança, e abre ali mesmo ao clicar em "Ver medidas" (escolha da Etapa 6, ainda sem o ok do Johan). O botão "Ver medidas" do cartão de pedido (Etapa 7) continua como foi aprovado: abre a mesma leitura numa janela.
- **Opção** (escolha com palavra, para Menina/Menino e para as peças): pílula com o círculo ou a caixinha e o nome. Marcada = borda `primaria`, fundo `rosa-claro` e texto `primaria-forte`; o foco do teclado desenha o anel na pílula inteira. Se faltar escolher, a borda fica vermelha e a frase de erro vem embaixo.
- **Lista de clientes:** no alto, a busca ("Nome ou telefone", com lupa; não diferencia maiúscula nem acento; só números = busca pelo telefone); embaixo, a contagem e os cartões em ordem de A a Z. O cartão inteiro é um botão: bolinha de iniciais, nome (se for comprido termina em "…"), telefone ou "Sem telefone", selo "2 crianças" / "1 criança" / "Sem crianças" e uma seta. Largura mínima de 26 rem por cartão: 3 por linha numa tela de 1366 px, 2 em 960 px e 1 em janela mais estreita.
- **Ficha da cliente:** "Voltar para clientes", bolinha grande (64 px) com as iniciais, nome em título, telefone e três botões de contorno: Conversar no WhatsApp, Editar e Excluir (vermelho só dentro da janela de confirmação). Abaixo, "Crianças" com o botão Adicionar criança e um cartão por criança: nome, selo Menina/Menino (igual para os dois), Editar e Excluir (cada um com o nome da criança para quem usa leitor de tela) e o "Ver medidas" recolhido. Sem crianças, aparece a frase "Nenhuma criança cadastrada ainda…".
- **Botão Voltar no alto** (toda tela que abre por cima de outra: a ficha da cliente, os formulários da cliente e da criança e o Novo pedido): botão discreto, com a seta e o destino escrito ("Voltar para clientes", "Voltar para a ficha", "Voltar para a Produção"), em cima do cartão ou do título, alinhado à esquerda. Faz o mesmo que o "Cancelar" de baixo; nos formulários fica desativado enquanto eles salvam. A tela nova sempre abre rolada para o topo, para o Voltar aparecer.
- **Histórico de pedidos** (ficha da cliente, depois das crianças; Etapa 7): título "Pedidos", a contagem ("3 pedidos") e uma linha-cartão por pedido, do mais novo para o mais antigo. Em negrito "Criança · Produto" ("Própria cliente · Produto" no pedido dela mesma); embaixo, em letra pequena, "Pedido de dd/mm/aaaa · Entrega dd/mm · R$ 380,00" (o pedido entregue diz "Entregue em dd/mm" no lugar da entrega; o cancelado não mostra data de entrega); à direita, o selo: neutro com o nome da etapa, verde em Entregue, vermelho em Cancelado. O cancelado aparece aqui, mas não no quadro de produção. Se a internet falhar, a frase de erro com "Tentar de novo" aparece só nessa seção, sem derrubar o resto da ficha.
- **Faixa de indicadores** (Vendas): uma faixa com 5 células (Faturamento, Lucro, Materiais, Vendas, A receber), cada uma com um marcador de cor da marca; números em Fredoka, de até 44 px (com 5 caixas lado a lado eles encolhem sozinhos para uns 31 a 37 px). Escolhas da Etapa 9 que a prévia não mostrava: embaixo de cada número vai uma frase pequena dizendo o que ele conta ("Dinheiro que entrou no período", "Vendas feitas no período, menos os materiais", "Gasto com materiais nos pedidos feitos no período", "Pedidos feitos no período", "O que ainda falta receber, de todos os pedidos"), para a mãe não ter que adivinhar; o número se encolhe sozinho se a caixa for estreita (`font-size: min(var(--fs-numero), 16cqi)`, com `container-type: inline-size` na célula, então "R$ 123.456,78" cabe sem cortar); abaixo de 1280 px de largura a faixa vira 3 caixas em cima e 2 embaixo (uma grade de 6 colunas: as de cima ocupam 2 cada, as de baixo 3 cada, para as duas linhas ficarem completas); enquanto o período não carrega, ou se a busca falha, os números ficam em "—".
- **Período** (Vendas, Etapa 9): logo abaixo do título, dois campos de data do próprio navegador, "De" e "Até", lado a lado (13 rem cada). A tela abre no mês de hoje. Erro (data em branco, ou "Até" antes de "De") aparece escrito embaixo do campo, como em todos os campos, e os indicadores e o histórico somem enquanto o período está errado.
- **Tabela:** cabeçalho em `superficie-suave`, linhas separadas por filete fino, valores à direita. A caixa tem cantos de 20 px e rola para o lado se a janela for mais estreita do que a tabela.
- **Histórico de vendas** (Vendas, Etapa 9): uma linha por venda, da mais nova para a mais antiga, com as colunas Data (dd/mm; o ano só aparece quando não é o atual), Mãe e criança (bolinha de iniciais, a mãe em negrito e a criança em letra pequena embaixo, ou "Própria cliente" quando o pedido é dela mesma), Produto (a quantidade vai embaixo, em letra pequena, só quando passa de 1), Pagamento (Pix ou Dinheiro), Valor total (à direita), Status (selo verde "Ativa" ou vermelho "Cancelada") e Ações. A venda cancelada tem o valor riscado e em cinza e nenhum botão; a venda ativa tem o botão discreto pequeno **Cancelar** (ícone de círculo com X; o rótulo para leitor de tela diz de quem é: "Cancelar a venda de Helena"). Sem vendas no período: "Nenhuma venda neste período.". Depois de cancelar, o foco vai para o título "Histórico de vendas", porque o botão que ela apertou deixou de existir.
- **Ordenar e filtrar a tabela** (Vendas, rodada de ajustes da Etapa 9; o Johan mostrou uma tabela de outro programa como exemplo): cada título de coluna é um botão (44 px de altura) com o nome e uma seta. A seta dupla diz "dá para ordenar"; a seta para cima ou para baixo, com o título em `primaria-forte`, mostra a coluna ordenada e o lado (o leitor de tela ouve o mesmo, pelo `aria-sort`). A tabela abre ordenada por Data, da mais nova para a mais antiga. No canto direito do cabeçalho fica o botão **Filtrar** (ícone de funil): ele abre uma segunda linha de cabeçalho, em `superficie-suave`, com um campo de busca "Filtrar…" em cada coluna (40 px de altura; o nome da coluna vai no rótulo para o leitor de tela, porque o texto "Filtrar…" some quando ela digita). Os campos se somam e não diferenciam maiúscula nem acento; abrir a linha leva o foco ao primeiro campo, e fechá-la **desliga os filtros**. Os campos nunca alargam as colunas (a largura delas continua sendo a do conteúdo), e o título de cada coluna não quebra linha, então "Valor total" nunca se parte em duas; se a janela for estreita demais, a tabela rola para o lado, como antes. Acima da tabela, à direita do título "Histórico de vendas", uma frase pequena diz o que se vê ("7 vendas, 1 cancelada." ou "Mostrando 2 de 7 vendas.") e, só quando há filtro, aparece o botão discreto pequeno **Limpar filtros** (ícone de X). Se nenhuma venda passa, a própria tabela diz "Nenhuma venda com esse filtro.".
- **Janela de confirmação:** fundo escurecido, título em forma de pergunta ("Excluir Camila Rocha?"), uma frase dizendo o que será apagado e que não dá para desfazer, e dois botões: "Voltar" (contorno) e a ação com o verbo (vermelho; é o único lugar do programa onde o botão vermelho aparece). No programa é o `<dialog>` do navegador: o foco começa em "Voltar" (o botão seguro), o Tab não sai da janela e a tecla Esc vale como "Voltar". Também é usada para avisar antes de apagar medidas digitadas que ficaram de fora ("Apagar medidas que ficaram de fora?"). Outro uso: excluir um pedido (título "Excluir o pedido de Helena?", a peça e o valor, "Já foram pagos R$ 190,00." quando há pagamento e o aviso de que os pagamentos e os materiais dele também serão apagados; botão vermelho "Sim, excluir"). **Variante sem vermelho** (Etapa 7): "Marcar como quitado?" pede confirmação porque não dá para desfazer, mas não apaga nada, então o botão da ação é rosa, com o ícone de visto ("Sim, quitar"), e o texto diz o valor e de quem é o pedido ("Isto registra o pagamento dos R$ 190,00 que faltam no pedido de Helena. Não dá para desfazer."). O vermelho continua só para quem apaga. Outro uso (Etapa 9): cancelar uma venda, com o título "Cancelar esta venda?"; o texto diz a criança (ou a cliente, no pedido dela mesma), a peça e o valor, que a venda deixa de contar no faturamento, no lucro, na quantidade de vendas e no que falta receber, que os valores já pagos também saem do faturamento (só quando houve pagamento), que ela continua no histórico marcada como cancelada e que não dá para desfazer; o botão da ação é vermelho, "Sim, cancelar a venda", mas com o ícone de alerta no lugar da lixeira, porque nada é apagado. **Variante sem vermelho** (ajuste da Etapa 9): "Arquivar o pedido de Fulana?"; o texto diz que o pedido sai do quadro de Produção mas continua no histórico da cliente e em Vendas, no mês em que foi feito, e que depois não dá para mexer nos pagamentos nem nos materiais dele pelo programa; o botão da ação é rosa, "Sim, arquivar", com o ícone de arquivo, e o foco começa em "Voltar". **Variante com palavra a digitar** (ajuste da Etapa 9, 5ª rodada): "Excluir Fulana?", para excluir uma cliente (com ou sem pedidos). É a janela larga (a mesma do "Ver medidas" e dos materiais), porque mostra o que vai embora: um parágrafo dizendo que a cliente, as crianças dela e os pedidos abaixo, com os pagamentos e os materiais, serão excluídos, que não dá para desfazer e que os pedidos também somem de Vendas, até dos meses passados (e, quando há dinheiro já recebido, quanto deixa de contar no faturamento); o rótulo "Pedidos que serão excluídos (9 pedidos, 2 cancelados)" e a lista deles, no mesmo desenho do histórico da ficha (linha-cartão com "Criança · Produto", ou "Própria cliente · Produto", datas e valor, e o selo da etapa ou o vermelho "Cancelado"), com linhas mais baixas e rolagem própria quando passa da altura da janela, para o campo e os botões ficarem sempre à vista; o campo "Para excluir, digite **confirmar**", onde o foco começa (e não nos botões, ao contrário da janela simples); só a palavra vai em negrito (`<strong>`, 700) e o resto do rótulo em peso normal (400), por isso este rótulo não usa `.campo__rotulo`, que é semi-negrito (600); e os botões "Voltar" (contorno) e "Sim, excluir tudo" (vermelho; para quem não tem pedidos, "Sim, excluir"). O botão da ação **nasce cinza** (o "ainda não liberado" descrito em Botões) e só fica vermelho quando a palavra está certa (maiúsculas e espaços não contam); apagou uma letra, volta a cinza. Clicar nele antes da hora, ou apertar Enter no campo com a palavra errada, mostra a frase de campo "Digite a palavra confirmar para excluir." embaixo do campo e nada é enviado. Enquanto o banco responde, o botão diz "Excluindo…"; um erro aparece dentro da janela, acima dos botões.
- **Identidade do ateliê** (tela Minha conta, Etapa 8; desenhada direto no programa, não está na prévia): dois cartões, "Dados da conta" (e-mail e Sair) e "Identidade do ateliê". No segundo ficam o campo Nome do ateliê ("Como ele aparece nos recibos."), o Instagram (opcional; "Só o nome do perfil, com ou sem o @.") e o grupo **Logo**: à esquerda o **quadro da logo**, um quadrado de até 14 rem de fundo branco (o papel do recibo), borda de 1,5 px e cantos de 12 px, que mostra a imagem inteira e esconde o que passa da borda; o ponteiro vira mão aberta e, enquanto ela arrasta, mão fechada. À direita (ou embaixo, se faltar largura): a frase de origem da imagem ("Imagem nova: ela só é guardada quando você clicar em Salvar."), o botão de contorno "Escolher imagem" (com ícone), o botão discreto "Centralizar" e o **controle de zoom**, deslizante de 100% a 400% com o valor escrito no rótulo ("Zoom: 250%"). Embaixo, a dica "PNG, JPG ou WEBP, de até 2 MB. Arraste a imagem dentro do quadro para mudar a posição." No fim do cartão, o botão Salvar; o aviso verde "Os dados do ateliê foram salvos." fica no alto da tela e some em 6 segundos. Quando a imagem não aparece, o quadro diz o motivo em letra pequena ("Carregando…", "Não foi possível abrir a logo salva." ou "Não foi possível carregar."). Escolhas da Etapa 8: quadro **quadrado** (o recibo da Etapa 9 repete o mesmo quadrado, só em outro tamanho); o quadro também se move com as setas do teclado quando está em foco.
- **Cópia de segurança** (tela Minha conta, Etapa 10; desenhada direto no programa, não está na prévia): um cartão depois da "Identidade do ateliê", com o título "Cópia de segurança", dois parágrafos de texto suave (o que o programa faz todo dia, e que quem cuida do programa é quem restaura; os arquivos têm dados das clientes), a linha "Última cópia: **hoje às 08:20**" (o valor em negrito; "ontem às…", "08/12/2026 às…" ou "ainda não foi feita nenhuma"; "conferindo…" enquanto pergunta), a pasta escrita em letra pequena e suave (o caminho quebra em qualquer ponto, para um caminho comprido não estourar o cartão), a caixa de mensagem e o botão de contorno **Fazer cópia agora**, que diz "Fazendo a cópia…" e fica desativado enquanto trabalha (o foco do teclado volta a ele no fim). A caixa usa a "Mensagem fora de um campo": verde, com visto ("Cópia feita: 6 clientes, 7 crianças, 7 pedidos, 6 pagamentos, 10 materiais."; some em 6 segundos) ou vermelha, com alerta ("A cópia de segurança não foi feita. <o motivo>"; fica até uma cópia dar certo). O cartão só aparece dentro do programa.
- **Faixa de aviso do alto** (Etapa 10): quando a cópia de hoje não pôde ser feita, uma caixa vermelha (a mesma "Mensagem fora de um campo", com o ícone de alerta) aparece **no alto de todas as telas**, acima do título, com a frase "A cópia de segurança de hoje não foi feita." e, à direita, o botão pequeno de contorno **Ver em Minha conta**. Não aparece em Minha conta (o cartão já conta tudo) e some sozinha quando existe uma cópia de hoje. O leitor de tela a lê na hora (`role="alert"`). Não estava na prévia: escolha minha, porque uma cópia que falha sem ninguém ver é pior do que nenhuma.

### Movimento

- **Os movimentos de tela do programa** (pedidos do Johan, rodadas de ajustes da Etapa 9): o fundo `rosa-claro` da aba atual, na barra do topo; o círculo do seletor de tema (sol e lua); o **cartão do pedido que muda de coluna**, no quadro de Produção; o **cartão do pedido novo**, que chega aparecendo; e o **corpo do cartão**, que minimiza e expande. O resto do programa continua parado, fora as trocas rápidas de cor ao passar o mouse (0,12 s) e o "Abrindo o programa…", que aparece suavemente. Abrir uma tela (como o formulário Novo pedido) não anima.
- **Tempo e curva:** 450 ms em todos (o Johan pediu "cerca de 450 ms"; é mais devagar do que os uns 300 ms que se usam para movimento de tela, e ficou como ele pediu). Quem já está na tela e muda de lugar (as abas, o círculo e o cartão que muda de coluna) usa `--suavizar`, `cubic-bezier(0.645, 0.045, 0.355, 1)`, uma "ease-in-out": sai devagar, acelera e chega devagar. Quem **entra** na tela (o cartão do pedido novo) usa `--entrada`, `cubic-bezier(0.215, 0.61, 0.355, 1)`, uma "ease-out": sai depressa e chega devagar, para responder logo. O tempo é o token `--duracao-marcador` (em milissegundos) e muda todos os movimentos de uma vez.
- **O que anima:** só `transform` e `opacity` (o fundo da aba também muda de largura, porque as abas têm larguras diferentes; e minimizar o cartão anima a altura: veja abaixo). A cor do texto da aba e a do ícone do tema mudam junto. Nunca `transition: all`.
- **Cartão que muda de coluna:** sai de onde estava e vai até o lugar novo, passando por cima dos outros cartões. Os cartões que só se ajeitam (abriram espaço ou fecharam o buraco) deslizam junto; o cartão excluído ou arquivado some de uma vez. Se o lugar novo ficar fora da janela, a página rola até ele.
- **Pedido novo:** começa transparente, um pouco menor (96%) e 1,5 rem mais embaixo, e chega ao lugar dele.
- **Minimizar e expandir o cartão:** o corpo do cartão (tudo menos o nome, o selo e a data) encolhe até zero, ou volta ao tamanho de verdade, em 450 ms com `--suavizar`, e esmaece. Aqui a **altura** é animada de verdade (junto com o recuo de cima e a opacidade), porque os cartões de baixo têm de subir e descer no mesmo ritmo; o `overflow: hidden` só vale enquanto desliza, para não cortar o anel de foco dos botões. A setinha gira meia volta no mesmo ritmo. Clicar de novo no meio do deslize continua de onde o corpo está, sem salto.
- **Abrir o programa não anima:** o fundo já nasce embaixo da aba certa e o círculo do lado certo do tema.
- **Sempre anima (decisão do Johan, 08/12/2026):** os movimentos acontecem mesmo com os "Efeitos de animação" do Windows desligados (*Configurações → Acessibilidade → Efeitos visuais*), que é o caso do PC dele. O programa não consulta `prefers-reduced-motion`. Voltar a respeitar a opção do Windows é possível: o começo do `styles.css` explica como.

### Ícones e logo

- **Ícones:** Lucide (licença ISC, em `design/LICENSE-Lucide-icones.txt`). Traço de 2 px, pontas redondas, 20 px, sempre ao lado de uma palavra (as duas exceções, pedidas pelo Johan: o seletor de tema e a setinha de minimizar do cartão). Entram nas telas como SVG; sem biblioteca externa.
- **Logo:** `src/img/logo-atelie.png` (1000 × 853 px, fundo transparente). A original que sua mãe mandou (4000 × 4000) fica em `design/logo-original.png`, para gerar ícone e outros tamanhos. Use sempre na proporção original, sem cortar, esticar nem trocar as cores. Sobre branco ou creme. Na barra do topo com 56 px de altura (menos que isso as letras somem); na tela de entrada com cerca de 280 px de largura (em janela baixa, até 820 px de altura, comum em notebook, ela cai para 160 px para o cartão caber sem barra de rolagem).
- **Logo enviada pela mãe** (Minha conta, Etapa 8): PNG, JPG ou WEBP de até 2 MB, mostrada num quadro quadrado com zoom de 1 a 4 e posição ajustável (a regra exata está em `styles.css`, em `.logo-quadro`, e no README). Enquanto nada foi enviado vale a logo do programa. A barra do topo e a tela de Entrada continuam com a logo do programa.
- Sem fotos de banco de imagens nem ilustrações extras: a logo já é a ilustração.

### Papel impresso

O recibo, a ficha do pedido e o relatório de vendas. Não estavam na prévia (ela só tinha o botão Recibo): foram desenhados direto no programa com as mesmas peças (Fredoka nos títulos, Figtree no resto, a cor de texto `tinta`, o `rosa` da marca), e é bom o Johan olhar. O código é a seção "Impressão" do `styles.css` e o `src/js/impressao.js`.

- **Folha:** A4 em pé, sempre no tema claro. O recibo e a ficha têm margem de impressora zero (o navegador então não escreve data, endereço e número de página nas bordas) e a folga vem do próprio papel (14 mm em cima e embaixo, 16 mm dos lados); como a ficha pode passar de uma folha, nela a folga de cima e de baixo se repete em cada folha (o conteúdo fica numa tabela de uma célula, cujo cabeçalho e rodapé são vãos de 14 mm); o relatório pode ter várias páginas e usa margem de página (12 mm em cima e embaixo, 10 mm dos lados). Uma linha da tabela nunca é cortada ao meio, e o cabeçalho da tabela se repete em cada página.
- **Medidas:** no papel a escala é de milímetros e pontos (texto 11 pt, tabelas 10 pt, rótulos 9 pt, título do documento 22 pt, nome do ateliê 19 pt), as variáveis `--folha-*` do `.papel`. A tela continua usando `rem` e `px`.
- **O alto:** a logo (o mesmo quadrado ajustável de Minha conta, com 26 mm), o nome do ateliê em Fredoka e o Instagram à esquerda; o nome do documento ("Recibo", "Ficha do pedido", "Relatório de vendas") à direita, com as linhas de apoio embaixo (a data de emissão; no relatório também o período). Embaixo, a **costura** (o tracejado rosa da marca, a única decoração, como na barra do topo). O recibo fecha com outra igual e "Obrigada pela confiança!".
- **Sem cor de fundo:** a janela de impressão do Windows costuma vir com "Gráficos de segundo plano" **desligado**, e então cor de fundo não sai no papel. Por isso nada depende de fundo: o selo (Quitado, Ativa, Cancelada, Venda cancelada) vira **contorno** com o texto colorido; a faixa "Venda cancelada" do recibo é uma caixa de borda vermelha com o texto em letras maiúsculas; os 5 números do relatório ficam numa faixa com bordas finas. A cor sozinha nunca diz nada (sempre há a palavra).
- **Sem materiais e sem lucro no recibo:** é o papel que vai para a cliente; materiais e lucro são contas internas do ateliê. A ficha, que fica na mesa de costura, traz os materiais.
- **Recibo de venda cancelada:** sai com a faixa "Venda cancelada" e o selo no lugar do "Falta pagar".

## Do's and Don'ts

### Do:
- **Do** usar só os nomes das variáveis do `src/styles.css` nas telas, nunca um valor solto.
- **Do** escrever o estado em palavra ao lado da cor (selo "Atrasado", "Pago", "Ativa").
- **Do** manter alvos de clique de 44 px ou mais e o anel de foco de 3 px em `primaria-forte`.
- **Do** usar `tabular-nums` em todo valor em dinheiro que aparece em coluna.
- **Do** conferir o contraste nos dois temas: texto 4,5:1, bordas de campo e foco 3:1.

### Don't:
- **Don't** usar as cores claras da marca como cor de texto ou como fundo grande.
- **Don't** usar `transition: all`; anime só `transform` e `opacity` (as exceções estão em Movimento).
- **Don't** depender de cor de fundo no papel impresso.
- **Don't** colocar ícone sem palavra (fora as duas exceções: seletor de tema e setinha do cartão).
- **Don't** usar o vermelho de perigo fora da janela que confirma apagar ou cancelar.
