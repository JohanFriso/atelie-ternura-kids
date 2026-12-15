---
name: Ateliê Ternura Kids
description: Programa de Windows do ateliê de vestidos infantis. Sistema visual do redesign "mesa de doces de festa infantil", tirado do código entregue (src/styles.css).
colors:
  papel: "#F6E9DD"
  placa-logo-escuro: "#FFFAEC"
  vitrine-escuro-ameixa: "#6B3552"
  vitrine-escuro-uva: "#4E3866"
  vitrine-escuro-hortela: "#1F5248"
  superficie: "#FFFFFF"
  superficie-suave: "#F9EEE6"
  linha: "#E2CDBF"
  borda-campo: "#968077"
  tinta: "#3B2A26"
  tinta-suave: "#6B544D"
  bloqueado: "#E4DFDC"
  rosa: "#F49DC0"
  rosa-claro: "#FDE6EE"
  lilas: "#CA98E2"
  menta: "#95F4DB"
  menta-claro: "#DDF7EF"
  lima: "#BBE073"
  manteiga: "#FFF7C4"
  marrom: "#885F32"
  bandeja-lilas: "#EEDCF8"
  bandeja-rosa: "#FBD8E5"
  bandeja-lima: "#E5F2C6"
  bandeja-menta: "#CCF4E8"
  bandeja-manteiga: "#FFEFAE"
  primaria: "#B83A72"
  primaria-hover: "#9E2F61"
  primaria-forte: "#832551"
  sobre-primaria: "#FFFFFF"
  ok-fundo: "#DDF7EF"
  ok-texto: "#1C6650"
  aviso-fundo: "#FBEFC9"
  aviso-texto: "#7A5200"
  erro-fundo: "#FDE4E0"
  erro-texto: "#A32B1E"
  erro: "#C0392B"
  erro-hover: "#A32B1E"
  erro-borda: "#C0392B"
  tinta-sobre-marca: "#3B2A26"
  papel-recibo: "#FFFFFF"
  papel-escuro: "#1C1418"
  superficie-escuro: "#33262E"
  superficie-suave-escuro: "#261C22"
  linha-escuro: "#4A3A44"
  borda-campo-escuro: "#A8929E"
  tinta-escuro: "#F8ECEF"
  tinta-suave-escuro: "#D4C0C8"
  bloqueado-escuro: "#4A4247"
  marrom-escuro: "#E2BE8F"
  bandeja-lilas-escuro: "#2B2440"
  bandeja-rosa-escuro: "#3A2231"
  bandeja-lima-escuro: "#283220"
  bandeja-menta-escuro: "#1C3430"
  bandeja-manteiga-escuro: "#352E1C"
  rosa-claro-escuro: "#4D2B3C"
  primaria-escuro: "#F28DB6"
  primaria-hover-escuro: "#F8A9C8"
  primaria-forte-escuro: "#FFC4DB"
  sobre-primaria-escuro: "#2B1420"
  ok-fundo-escuro: "#1F3B32"
  ok-texto-escuro: "#9DE5CB"
  aviso-fundo-escuro: "#40351A"
  aviso-texto-escuro: "#F3D88F"
  erro-fundo-escuro: "#482320"
  erro-texto-escuro: "#FFB8AC"
  erro-borda-escuro: "#FF7A6A"
typography:
  enfeite:
    fontFamily: "Style Script, Segoe Script, cursive"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 1.1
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
  titulo-2:
    fontFamily: "Fredoka Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
  titulo-3:
    fontFamily: "Fredoka Variable, Segoe UI, system-ui, sans-serif"
    fontSize: "1.5rem"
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
  raio: "0.875rem"
  raio-medio: "1.125rem"
  raio-grande: "1.5rem"
  raio-palco: "2rem"
  raio-pilula: "999px"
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
    rounded: "{rounded.raio}"
    padding: "0 1.5rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.primaria-hover}"
  button-outline:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.primaria}"
    rounded: "{rounded.raio}"
    padding: "0 1.5rem"
    height: "3rem"
  button-outline-hover:
    backgroundColor: "{colors.rosa-claro}"
    textColor: "{colors.primaria-forte}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.primaria}"
    rounded: "{rounded.raio}"
  button-danger:
    backgroundColor: "{colors.erro}"
    textColor: "#FFFFFF"
    rounded: "{rounded.raio}"
    height: "3rem"
  button-blocked:
    backgroundColor: "{colors.bloqueado}"
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.raio}"
  input:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.raio}"
    padding: "0 1rem"
    height: "3rem"
  card:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.raio-grande}"
    padding: "1.5rem"
  order-card:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.raio-medio}"
    padding: "1rem"
  tray-column:
    backgroundColor: "{colors.bandeja-rosa}"
    rounded: "{rounded.raio-grande}"
    padding: "0.75rem"
  indicator:
    backgroundColor: "{colors.bandeja-menta}"
    rounded: "{rounded.raio-grande}"
    padding: "1.5rem"
  chip:
    backgroundColor: "{colors.superficie-suave}"
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.raio-pilula}"
    typography: "{typography.label}"
  nav-tab-active:
    backgroundColor: "{colors.rosa}"
    textColor: "{colors.tinta-sobre-marca}"
    rounded: "{rounded.raio-pilula}"
    height: "2.75rem"
  dialog:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.raio-grande}"
    padding: "2rem"
    width: "32rem"
---

# Design System: Ateliê Ternura Kids

## Overview

**Creative North Star: "A mesa de doces do ateliê"**

Cada área de trabalho é uma bandeja da sua cor pastel; cada pedido é uma forminha branca pousada nela; o marrom-brigadeiro (cacau) é a tinta. O chão é uma toalha manteiga bem clarinha, com poá fraquinho e "confeitos" (manchas pastel paradas) nos cantos. A Entrada é a peça mais expressiva (vitrine colorida, logo num pratinho branco, frase cursiva); as telas de trabalho são calmas e legíveis, para uso várias vezes por dia num notebook simples.

O tema escuro é a "festa à noite": cacau com toque de ameixa, bandejas tingidas escuras, confeitos com brilho baixo. Só os valores mudam; os nomes dos tokens são os mesmos.

**Key Characteristics:**
- Chão manteiga com poá e confeitos (só na tela), bandejas tingidas por etapa, cartões brancos com sombra quente.
- Botão principal framboesa cheio; secundário de contorno; estado sempre escrito em palavra.
- Fredoka nos títulos e números, Figtree no texto, Style Script só como enfeite grande.
- Costura rosa tracejada como fio que amarra tudo (sob a barra, nas ações do cartão, no papel impresso).
- Movimento curto nas interações (140–240 ms) e deslizes de 450 ms para o que muda de lugar.

## Colors

Pastéis da logo sobre base neutra quente; a ação é um rosa framboesa profundo.

### Primary
- **Framboesa** (`primaria`): botão principal, links, contorno do secundário, cursor de digitação. Hover em `primaria-hover`; `primaria-forte` é o texto sobre `rosa-claro` e o anel de foco. No escuro a primária fica clara e o texto do botão fica escuro (`sobre-primaria-escuro`).

### Secondary
- **Rosa chiclete** (`rosa`): costura tracejada, etapa "Em produção", seleção de texto, avatar. No modo claro, a aba ativa e o sol/lua escolhido são `rosa` cheio com texto `tinta-sobre-marca` (6,4:1); no escuro, `rosa-claro` escuro com fio framboesa. **Rosa-claro** (`rosa-claro`): hover dos botões de contorno e discretos, linha da tabela sob o mouse, coluna-alvo do arrasto, halo do campo em foco.

### Tertiary
- **Lilás** (`lilas`, etapa Aprovado), **Pistache** (`lima`, etapa Finalizado), **Menta** (`menta`, etapa Entregue), **Manteiga** (`manteiga`, confeito da vitrine). Cada uma tem a sua **bandeja** (`bandeja-*`): o fundo tingido das colunas, indicadores, lista de clientes e faixas de cartão.
- **Brigadeiro** (`marrom`): bolinha do indicador manteiga e detalhes; no escuro vira `marrom-escuro`.

### Neutral
- **Toalha** (`papel`, #F6E9DD, um doce de leite clarinho): fundo da janela. **Três degraus de claridade no modo claro:** toalha creme quente < bandejas em pastel firme < forminhas brancas. Se os três ficam quase igualmente claros, a tela fica "branco sobre branco" e apagada (foi o que o teste no programa mostrou com o creme quase branco de antes). **Forminha** (`superficie`): cartões, barra, campos, janelas. **Recuado** (`superficie-suave`): cabeçalho de tabela, ficha de medidas, campo desativado. **Linha** (`linha`): bordas decorativas. **Placa da logo** (`placa-logo-escuro`, #FFFAEC): só no tema escuro, um creme quase branco atrás da logo da barra e da Entrada, para os contornos marrons dela não sumirem. **Borda de campo** (`borda-campo`, 3:1): campos, opções.
- **Cacau** (`tinta`) e **cacau suave** (`tinta-suave`): texto. `tinta-sobre-marca` é o cacau fixo sobre pastéis nos dois temas.
- Estados: pares `ok-*`, `aviso-*`, `erro-*` (fundo + texto). `erro` só no botão que confirma apagar/cancelar, texto branco nos dois temas.

### Named Rules
**The Contraste Medido Rule.** Todo texto tem 4,5:1 ou mais nos dois temas; bordas de campo e anel de foco, 3:1 ou mais. Medido neste build: menor par de texto no claro é `primaria` sobre `papel` (5,18:1); no escuro, `tinta-suave` sobre `bloqueado` (5,63:1).

**The Pastel Nunca É Letra Rule.** Rosa, lilás, menta, pistache e manteiga nunca são cor de texto. Aparecem como bolinhas, costura, cabeçalhos de coluna, avatar e a vitrine da Entrada; com texto em cima, o texto é `tinta-sobre-marca` (5,9:1 ou mais). Áreas grandes de trabalho usam as `bandeja-*`, não o pastel puro.

**The Palavra Antes da Cor Rule.** Nenhum estado depende só da cor: "Atrasado", "Pago", "Cancelada" sempre escritos; a aba ativa e o alvo do arrasto também mudam de forma (pílula cheia ou fio interno, tracejado). Botão desligado com motivo escrito ("Para arquivar, marque o pedido como quitado.") fica cinza `bloqueado`, nunca rosa desbotado.

## Typography

**Display Font:** Fredoka Variable (com Segoe UI, system-ui)
**Body Font:** Figtree Variable (com Segoe UI, system-ui)
**Enfeite:** Style Script (com Segoe Script), substituta gratuita da Intro Script/Rencana pedida.

**Character:** Fredoka redonda como as letras da logo; Figtree clara e firme para ler e digitar. Fontes locais (woff2 em `src/fonts`), nada da internet.

### Hierarchy
- **Enfeite** (400, 3rem; 2,5rem em janela baixa, 1.1): só a frase de boas-vindas da Entrada.
- **Display** (600, até 2,75rem, encolhe com `min(…, 16cqi)`, 1.1): números dos indicadores.
- **Headline** (600, 2,375rem, 1.2): título da tela (h1).
- **Título 2 / 3** (600, 1,875rem / 1,5rem): título da Entrada, títulos de cartão.
- **Title** (600, 1,25rem): nome no cartão de pedido, cabeçalho de coluna, nome do ateliê na barra, legenda da ficha.
- **Body** (400, 1,0625rem = 17px, 1.55): texto, campos, botões (botões em 600).
- **Label** (600, 0,875rem = 14px): selos, legendas, cabeçalho de tabela. É o menor tamanho permitido.

### Named Rules
**The Coluna Alinhada Rule.** Todo valor em dinheiro usa `tabular-nums`.
**The Cursiva Grande Rule.** Style Script só em enfeite de 2,5rem ou mais; nunca em texto de leitura.

## Layout

Coluna central de até 90rem (1440px) com recuo `esp-6`/`esp-5`; a barra do topo (4,5rem, presa no alto) usa a mesma largura. Espaços em múltiplos de 4px (`esp-1` a `esp-8`). O programa abre a partir de 860px.

- **Produção:** 4 bandejas iguais lado a lado (gap 1rem), altura até o pé da janela; abaixo de 1100px, 2 por linha.
- **Vendas:** 5 indicadores; abaixo de 1280px, 3 + 2 (grade de 6). Tabela rola na própria caixa.
- **Clientes:** lista em `auto-fill` de 26rem dentro de uma bandeja lilás. **Minha conta:** 1,5fr + 1fr; uma coluna abaixo de 1100px.
- **Entrada:** palco de até 60rem (vitrine + formulário de 26rem); em janela baixa (820px / 640px / 560px) logo e prato encolhem.
- **Impressão:** recibo, ficha e relatório ficam fora deste redesign de propósito (estilos de impressão inalterados). O tema escuro só vale em `@media screen`; o papel sai sempre claro, sem depender de cor de fundo, e não leva poá nem confeitos.

## Elevation & Depth

Sombras quentes (marrom e rosa no claro, preto no escuro), sempre caindo para baixo como luz vinda de cima. Três níveis:

- **Repousa** (`--sombra-1`): cartões, barra, indicadores, tabela, botão de contorno, itens da lista.
- **Levantado** (`--sombra-2`): hover do cartão de pedido e do item de lista, cartão gravando ou viajando de coluna, prato da Entrada.
- **Flutua** (`--sombra`): janelas de confirmação, palco da Entrada, faixa de versão nova.
- **Confeito** (`--brilho-botao`): só o botão principal (luz em cima, sombra rosada embaixo).

**The Só Levanta o Que Se Clica Rule.** A sombra sobe ao passar o mouse apenas em coisas clicáveis (cartão de pedido, item de lista).

## Shapes

Tudo arredondado, como confeitaria: `raio` (0,875rem) em botões, campos, opções, cabeçalho de coluna; `raio-medio` (1,125rem) na forminha (cartão de pedido) dentro da bandeja de `raio-grande` (1,5rem), que também vale para cartões, indicadores e janelas; `raio-palco` (2rem) só no palco da Entrada; `raio-pilula` em selos, abas, contagem e seletor de tema. Círculos: avatar, bolinhas de cor, prato. Bordas de 1px (decoração) e 1,5px (campos). O tracejado rosa de 2px é a costura.

## Components

### Buttons
- **Principal:** framboesa cheio, 3rem de altura, texto 600, `--brilho-botao`. Hover escurece.
- **Contorno:** fundo branco, borda e texto framboesa, `--sombra-1`; hover em `rosa-claro`.
- **Discreto:** sem fundo nem borda; hover em `rosa-claro`.
- **Perigo:** `erro` com texto branco, só na janela que confirma apagar/cancelar.
- **Pequeno:** 2,75rem (44px, o alvo mínimo); **ícone só** é um quadrado de 44px com `aria-label`.
- **Estados:** aperto `scale(0.97)` em 140ms; `:disabled` = 50% (ocupado); `aria-disabled` = cinza `bloqueado`, ainda clicável para explicar o que falta; **gravando** (`.botao--carregando`) = o ícone vira uma rodinha (aro de 2px girando em 0,7s), cor cheia, sem o texto pular.

### Inputs / Fields
- **Style:** rótulo sempre visível em cima (600); caixa de 3rem, borda 1,5px `borda-campo`, fundo `superficie`, `raio`.
- **Focus:** borda framboesa + halo interno `rosa-claro` de 4px + anel global de 3px `primaria-forte`.
- **Error / Disabled:** borda `erro-borda` e dica em `erro-texto` 600; desativado em `superficie-suave`.
- **Opções** (rádio/caixinha): etiqueta inteira clicável; escolhida = `rosa-claro` + borda framboesa (e a marca do input).

### Bandejas (colunas e caixas)
Fundo `bandeja-*` da etapa, borda de 1px com 40% da cor, `raio-grande`, recuo 0,75rem. Cabeçalho cheio na cor da etapa com texto cacau e contagem numa pílula branca. No escuro o cabeçalho vira a bandeja um pouco mais acesa, texto claro e uma bolinha da cor da etapa. Alvo de arrasto: tracejado framboesa de 3px + `rosa-claro`.

### Cartão de pedido (a forminha)
Branco, `raio-medio`, borda `linha`, `--sombra-1`, cursor de arrastar. Nome em Title, selo de prazo na linha de baixo, data de entrega em 700. Ações separadas por costura rosa tracejada; Avançar (cheio) é a ação principal. Hover: `--sombra-2` e borda tingida da etapa, sem `transform`. Gravando: `aria-busy` com borda framboesa e `--sombra-2`. Setinha que minimiza o corpo.

### Indicadores
Cinco bandejas (rosa, menta, lilás, pistache, manteiga) com `--sombra-1`, um "docinho" (bolinha de 0,875rem com aro branco) ao lado do rótulo, número em Display.

### Itens de lista (clientes)
Botão inteiro: avatar, nome (reticências), setinha. Hover: `rosa-claro`, borda rosa, `--sombra-2` e a setinha anda 3px, sem subir (subir fazia o item fugir do cursor); clique: `scale(0.98)`.

### Janela (dialog)
`<dialog>` nativo, 32rem (larga: 40rem, rola por dentro), `raio-grande`, `--sombra`, cortina cacau 50% (60% preto no escuro). Ações à direita.

### Criar e editar roupa (janela)
Na ficha de medidas, depois das caixinhas, na mesma linha: dois botões **discretos e pequenos** (`botao--discreto botao--pequeno`, 2,75rem), ícone `mais` + "Criar" e ícone `editar` + "Editar". Abrem a janela larga (`dialogo--larga`). **Nova roupa:** "Nome da roupa" (40 letras) e um grupo "Medidas" com uma linha por medida; cada linha é um campo com o ✕ (`botao--discreto botao--pequeno botao--icone`, ícone `cancelar`, `aria-label` "Tirar a medida N") só nas medidas **novas**; "Adicionar medida" (contorno, pequeno) cria a linha e leva o cursor a ela; a frase "Em centímetros, como as outras medidas." fica embaixo. **Editar roupa:** primeiro "Qual roupa?" com um botão de contorno por roupa (as mesmas pílulas das opções); ao escolher, a mesma janela vira o formulário preenchido (medidas que já existem também com ✕, que pede confirmação). Roupa que divide medidas (Calça, Short e Saia) mostra um aviso `aviso` ("Estas medidas também valem para …"). Erros: a frase embaixo do campo certo (borda e texto `erro`) e o cursor nele; erro de internet, na caixa `mensagem--erro` perto do Salvar. Enquanto grava: campos e botões desativados, "Salvando…", e o Esc não fecha a janela. **Remover** (esconder, nada é apagado): na fileira de ações da janela Editar, à esquerda e sozinho (`botao--perigo botao--afastado`, ícone `excluir`, "Remover roupa"); Voltar e Salvar ficam à direita. Os dois removers abrem a janela de confirmar (`confirmar`, vermelho): "Remover a roupa X?" / "Remover a medida X?". Se há pedido em andamento que usa a roupa, não há confirmação: a frase aparece na caixa `mensagem--erro` e diz quais são os pedidos. O ✕ das medidas que já existem é o mesmo ✕ das novas; a das novas tira na hora, a das existentes confirma e só vale ao Salvar. Para o teclado: ao tirar uma linha o cursor vai para a vizinha; ao fechar, volta ao botão que abriu (os dois botões nascem uma vez por ficha e voltam à linha a cada redesenho).

### Abas e marcador
Abas em pílula de 2,75rem, texto `tinta-suave` 600. O fundo da aba atual é um marcador separado (`rosa-claro` com fio interno framboesa) que desliza e muda de largura; o texto muda de cor no mesmo ritmo.

### Seletor de tema
Pílula `superficie-suave` com dois botões redondos (sol, lua) de 2,75rem; um círculo `rosa-claro` com anel framboesa desliza para o tema ativo. A troca de cores é um crossfade (view transition) com o seletor fora da foto.

### Mensagens e selos
Mensagem: ícone + frase 600 no par de estado, `raio`, chega descendo 6px. Selo: pílula 14px. Faixa de versão nova: `rosa-claro` com borda framboesa, presa no pé, sobe ao chegar.

### Textura e assinatura
- **Toalha:** `--confeitos` (4 gradientes radiais pastel, sem blur) + `--poa` (bolinha de 1,5px a cada 22px) numa camada fixa atrás de tudo. A camada tem `will-change: transform` (desenhada uma vez). As faixas coloridas no alto dos cartões (Minha conta, ficha da cliente) são uma camada lisa (`::before`), nunca gradiente: medido, gradiente em cartão alto pesa muito para desenhar.
- **Vitrine da Entrada:** gradiente rosa → lilás → menta (versão funda no escuro: `vitrine-escuro-ameixa` #6B3552 → `vitrine-escuro-uva` #4E3866 → `vitrine-escuro-hortela` #1F5248, só nesse gradiente) com poá, dois confeitos parados (manteiga e pistache) e o prato branco com costura tracejada.
- **Costura:** tracejado rosa sob a barra (10px de ponto, 8px de vão) e nas ações do cartão.

### Movimento
O programa sempre anima, mesmo com os efeitos do Windows desligados: decisão registrada do dono (PROGRESSO_REDESIGN.md). O comentário em `src/styles.css` diz como voltar a respeitar `prefers-reduced-motion`. Nunca `transition: all`.

| Token | Valor | Onde |
|---|---|---|
| `--rapido` | 140ms, `--solta` | aperto (botão, opção, aba), setinha dos `<details>`, clique no item de lista |
| `--medio` | 200ms, `--solta` | hover de cor/sombra/borda, halo do campo, hover do cartão e da linha de tabela, hover do item de lista |
| `--chegada` | 240ms, `--solta` | mensagem desce 6px; chegada da tela (sobe 8px, 30ms entre blocos, até 6; o quadro só clareia); lista de clientes na 1ª vez (6px, 25ms, até 12; a lista fica fora da chegada da tela, e Minha conta entra cartão por cartão); faixa de versão sobe 12px |
| `--duracao-marcador` | 450ms, `--suavizar` | marcador das abas, círculo do tema, cartão que viaja de coluna (FLIP), abrir/fechar corpo do cartão, giro da setinha |
| `--entrada` | curva ease-out | cartão de pedido novo chegando (sobe 1,5rem, de 0,96) |

Pontuais: janela 220ms (sobe 8px, de 0,96; fecha na hora); troca de tema 300ms; Entrada: palco 560ms, prato 620ms (+80ms), frase "se escreve" 900ms (+260ms); "Abrindo…" só aparece após 0,5s.

Momentos (segunda rodada de animações, pedida pelo Johan; todos só com `transform` e `opacity`, sem desfoque):
- **Brilho de chegada:** o cartão que termina de deslizar para outra coluna acende um anel na cor dela (`.pedido::after`), 900ms, uma vez.
- **Confeitos:** ao chegar em Entregue, 9 bolinhas e tirinhas (rosa, menta, pistache, lilás, framboesa) voam do alto do cartão e somem (~1s), numa camada presa à janela (`.festa`). É o único momento de festa: raro, por isso não cansa.
- **"Pago" com estalo:** o selo do pedido recém-quitado cresce além e volta (420ms) e a marquinha de certo se desenha (360ms, +180ms). Nos outros pedidos o selo aparece parado.
- **Sol/lua:** o ícone escolhido gira para o lugar (sol um quarto de volta, lua balança), `--duracao-marcador`.
- **Costura:** ao trocar de aba, o tracejado anda dois pontos na direção da aba nova, no ritmo do marcador; interrompida, continua de onde está.
- **Números de Vendas:** quando mudam, correm do valor de antes até o novo (450ms, chegando devagar). Na primeira vez aparecem direto. O relatório sempre leva o número final.
- **Entrada:** o formulário chega em sequência (título, frase, campos, botão, ajuda; 60ms entre eles, a partir de 140ms); os dois confeitos da vitrine flutuam indo e voltando (14s e 18s), só enquanto a tela está à vista.
- **"+":** nos botões de criar, o "+" dá um quarto de volta com o mouse em cima (`--medio`).

Não fazer (avaliado e recusado): bolinhas com desfoque se mexendo sem parar atrás das telas de trabalho (pesa no notebook e distrai dos números); selo "No prazo" mexendo com o mouse (parece botão); linha da tabela subindo com o mouse (foge do cursor); cascata ao filtrar clientes (a busca responde na hora).

## Do's and Don'ts

### Do:
- **Do** usar só os nomes do `:root` de `src/styles.css`; o tema escuro troca valores, não nomes.
- **Do** pôr áreas de trabalho numa bandeja tingida e o conteúdo em forminhas brancas com `--sombra-1`.
- **Do** escrever o estado em palavra e manter alvos de 44px ou mais com anel de foco de 3px.
- **Do** medir o contraste nos dois temas antes de introduzir um par novo.
- **Do** usar 450ms + `--suavizar` para o que muda de lugar e 140–240ms + `--solta` para o resto.

### Don't:
- **Don't** usar rosa, lilás, menta, pistache ou manteiga como cor de texto.
- **Don't** usar `transition: all` nem `transform` no hover do cartão de pedido (atrapalha a medida do deslize).
- **Don't** usar o vermelho de perigo fora da confirmação de apagar/cancelar.
- **Don't** colocar ícone sem palavra (exceções: seletor de tema e setinha do cartão).
- **Don't** levar poá, confeitos, tema escuro ou cor de fundo para o papel impresso.
