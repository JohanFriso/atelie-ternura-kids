# Progresso do redesign visual

Diário do redesign pedido no [PROMPT_REDESIGN.md](PROMPT_REDESIGN.md). Branch: `redesign-visual` (nunca push, nunca merge na main). **Para retomar:** ler este arquivo inteiro, depois o DESIGN.md (seção "Direção nova") e o `git log --oneline` da branch. A direção completa, com o "contrato" do Impeccable, está em `.impeccable/surfaces/src-index-html.md`.

## Situação agora

- [x] Etapa 1 — Inspeção e diagnóstico (commit `fd20862`)
- [x] Etapa 2 — Planejamento visual (commit `3e180e6`)
- [x] Etapa 3 — Implementação: base `15f3318`, Entrada `377579d`, Vendas `4c9cfa3`, Produção `4e35386`, Clientes `eb13941`, Minha conta `dc7bcdc`
- [x] Etapa 4 — Revisão e validação: tema `9c4e1b0`, rodinha `24881f2`, revisão do Impeccable `4bea46d` (+ DESIGN.md no fim)
- [x] Resumo final e lista do que testar (abaixo)

## Decisões e porquês

| Quando | Decisão | Por quê | Quem decidiu |
| --- | --- | --- | --- |
| Etapa 1 | O programa continua **sempre animando**, mesmo com os "Efeitos de animação" do Windows desligados (não segue `prefers-reduced-motion`). | O PC do Johan tem a opção desligada; com ela respeitada, ele não veria nenhuma animação. Confirmação da decisão de 08/12/2026. | Johan (pergunta da Etapa 1) |
| Etapa 1 | Rencana e Intro Script **não** entram; no lugar, fontes parecidas de licença aberta (OFL), embutidas em `src/fonts/`. | A Rencana grátis parece não ter acentos e a licença não diz se pode redistribuir; a Intro Script é paga e exige licença de embutir. O repositório é público. | Johan (pergunta da Etapa 1) |
| Etapa 1 | DESIGN.md reorganizado no formato do Impeccable, sem perder conteúdo (retrato da 0.2.3). | Guardar o "antes" antes de redesenhar. | Johan |
| Etapa 1 | As capturas que o Johan mandou **não** vão para o repositório (a pasta `referencias/` não existe). | Têm nomes, telefones e o e-mail de acesso; o repositório é público. | Claude |
| Noite de 10/12 | Seguir sem pausas de aprovação, decidindo o mais razoável e anotando aqui. | Pedido do Johan antes de dormir. | Johan |
| Etapa 2 | **Direção: "a mesa de doces da festa infantil"**: cada área é uma bandeja da sua cor pastel, cada pedido uma forminha branca, o marrom-brigadeiro é a tinta; poá bem fraco e "confeitos" (orbes parados) no fundo. | O Impeccable sorteia a direção entre 7 candidatas tiradas do mundo do ateliê (para fugir do visual padrão de IA); saiu a nº 6. Ninguém podia escolher na página de decisão esta noite, e a regra dele para isso é seguir com a sorteada. Ela casa com a paleta pedida (os pastéis são os da mesa de doces e o marrom é o brigadeiro). | Claude (sorteio do Impeccable) |
| Etapa 2 | **Lilás = `#CA98E2`**, o das letras da logo, como a "lavanda harmoniosa". | Fica em harmonia com a logo que aparece do lado; passa no contraste (5,9:1 com o texto cacau). | Claude |
| Etapa 2 | **Fontes:** Fredoka continua no lugar da Rencana (já estava no projeto, é a alternativa livre mais parecida: redonda e brincalhona); **Style Script** entra no lugar da Intro Script, só como enfeite grande na Entrada. | Rencana e Intro Script não estão no projeto (veja Etapa 1). Style Script é OFL. Ela é mais "pincel" que a Intro Script Light (que é traço fino e uniforme); foi a mais parecida em clima entre as livres. | Claude |
| Etapa 2 | **Download:** `src/fonts/style-script-400-latin.woff2` (31.008 bytes), do Google Fonts pelo `impeccable font-fetch`; licença `src/fonts/LICENSE-StyleScript-OFL.txt` (4.489 bytes) do repositório google/fonts. Apaguei o arquivo `latin-ext` que veio junto (português não precisa dele). | Regra da noite: registrar o que for baixado. Nenhuma dependência de programa (npm, cargo) foi instalada. | Claude |
| Etapa 2 | **Durações:** os deslizes de 450 ms ficam (marcador das abas, círculo do tema, cartões do quadro). O que é novo usa tempos curtos: aperto 140 ms, passar o mouse 160–200 ms, entrada de tela 240 ms, janelas 220 ms. | Os 450 ms foram pedido explícito do Johan; o Emil (skill de animação) recomenda < 300 ms para micro-interações, então elas ficam curtas. | Claude |
| Etapa 2 | **Cliques rápidos em ◀ ▶:** a proteção continua (enquanto o banco grava, os botões do cartão não aceitam outro clique), mas agora o cartão **mostra** que está gravando (rodinha no botão, `aria-busy`). O deslize parte de onde o cartão está, sem pular. | Trocar a proteção por "fila de cliques" mudaria o que é gravado no banco (lógica de negócio, proibida). O problema real era não ver que o clique foi recebido. | Claude |
| Etapa 2 | **Tamanho da janela:** o mínimo cai de 960×600 para 860×460 (no `src-tauri/tauri.conf.json`), e as telas passam a funcionar nesse tamanho. | Num notebook 1366×768 com o Windows em 125% a área útil é ~1093×576, e em 150% ~911×472: com o mínimo antigo a janela não cabia na tela. | Claude |
| Etapa 2 | **DESIGN.md:** agora só ganhou a seção "Direção nova (em construção)" no alto; a reescrita completa (e o `.impeccable/design.json`) vem no fim da Etapa 4, a partir do programa pronto. | O pedido manda atualizar o DESIGN.md na Etapa 2; o Impeccable manda documentar o que foi construído, não o que se pretendia. Assim valem os dois. | Claude |
| Etapa 2 | Para testar sem o banco de verdade, o servidor de teste (fora do projeto, na pasta temporária do Claude) ganha **dados inventados** (pedidos, clientes, vendas). Nada disso vai para o repositório. | Sem dados, as telas apareceriam vazias e não daria para conferir cartões, deslizes, tabela e indicadores. | Claude |
| Etapa 3 | **Troca de tema** por "view transition" do navegador (crossfade de 300 ms); o par sol/lua fica fora da foto para o círculo continuar deslizando ao vivo. | Trocar as cores com `transition` em todos os elementos pesaria no PC simples e não pega os gradientes do fundo; a view transition é uma foto só. Sem o recurso, a troca é na hora, como antes. | Claude |
| Etapa 3 | **Entrada** ganhou a frase "Bem-vinda ao ateliê" (texto novo, enfeite) e a logo num pratinho. | O pedido pede a Entrada em modo expressivo; a frase é saudação, não promete nada. A logo da vitrine leva o nome do ateliê para o leitor de tela. | Claude |
| Etapa 3 | **Botões do cartão de pedido:** Avançar/Arquivar viraram o botão cheio; Voltar ficou de contorno. Só mudou a classe no `producao.js`. | No diagnóstico, os três botões rosa de contorno competiam. | Claude |
| Etapa 3 | **Indicador Materiais** passou de rosa para manteiga (havia dois rosas). | Usar a manteiga da paleta, que estava sem papel nenhum. | Claude |
| Etapa 3 | **Minha conta** em duas colunas (só agrupei os cartões em dois `div`; ids, textos e ordem do Tab iguais). | A metade da direita sobrava vazia. | Claude |
| Etapa 4 | **Testes sem janela:** as capturas e os testes de interrupção rodaram num Chromium sem janela que já estava no PC (o do Playwright, em `%LOCALAPPDATA%\ms-playwright`), controlado por um script na pasta temporária. Nada foi instalado. | O painel de navegador do Claude, em segundo plano, não desenha quadros: as animações ficavam paradas e as capturas saíam no meio da troca. | Claude |
| Etapa 4 | **Selo do prazo** ("No prazo", "Atrasado") numa linha só dele, embaixo do nome do cartão. O cartão fica ~1,5 linha mais alto. | Com 4 colunas o selo apertava o nome: uns quebravam e outros não, e as datas de entrega desalinhavam. Achado pelo revisor e pelo meu teste de nomes longos. | Claude |
| Etapa 4 | **Clientes** numa bandeja lilás e **Minha conta** com uma faixa da cor no alto de cada cartão. | O revisor apontou que eram as duas telas com cartão branco direto no chão, o que a direção recusa. | Claude (revisor do Impeccable) |

## Problemas e pendências

- **Tamanho inicial da janela** (1200×760) continua o mesmo. Num notebook 1366×768 com o Windows em 150%, ela abre maior que a tela (dá para maximizar; o mínimo novo, 860×460, cabe). Não mudei porque o tamanho inicial foi escolha sua; se quiser, dá para abrir maximizada (`"maximized": true` no `tauri.conf.json`).
- No navegador de teste a captura de tela às vezes sai "atrasada" (mostra um quadro de antes): o painel fica em segundo plano. Por isso as conferências da Etapa 4 rodaram num Chromium sem janela (veja as decisões).
- **Não testei no WebView2 de verdade** (o programa instalado), nem com o Windows de fato em 125%/150%: simulei os tamanhos (1093×576 e 911×472). O WebView2 é o mesmo motor do Chromium, então deve sair igual, mas vale você conferir (lista no fim).
- O cartão "Cópia de segurança" e a linha de versão só aparecem dentro do programa: no teste, a coluna direita da Minha conta ficou vazia. Conferir lá.

## Etapa 4: o que foi conferido

| Conferência | Como | Resultado |
| --- | --- | --- |
| Rolagem lateral | 1366×768, 1093×576 (125%), 911×472 (150%), 860×460 (mínimo), as 4 telas | Nenhuma |
| Capturas, dois temas | Chromium sem janela, dados inventados | Revisadas por mim e pelo revisor do Impeccable; 5 ajustes feitos (`4bea46d`) |
| Detector do Impeccable | `impeccable detect` | Só avisos de "valor ainda não documentado" (viraram tokens) e duas escolhas da marca (fundo creme, costura tracejada), registradas como permitidas |
| Interromper animações (Emil) | 4 trocas de aba em 120 ms; 5 cliques no tema em 750 ms; 3 cliques no mesmo "Avançar" com o banco lento; 2 cartões andando juntos; minimizar/expandir 5× | Tudo termina no estado do último clique, sem animação presa, uma gravação só. O marcador das abas nunca "salta": os passos grandes medidos eram quadros que o navegador demorou a desenhar (veja Desempenho), e o deslize continua no tempo certo. **Corrigido:** cliques rápidos no tema podiam terminar no tema errado (`9c4e1b0`) |
| Salto de layout (Emil) | Posição do texto e largura do botão antes e durante o "gravando" | A rodinha empurrava o texto do "Avançar ›"; corrigido, agora idênticos (`24881f2`) |
| Tela "pulando" quando os dados chegam (Emil, `fix-layout-shift`) | Banco de mentira demorando 2 s; medida de deslocamento do próprio navegador (CLS) em cada tela | Vendas 0,003, Produção 0,001, Clientes e Minha conta 0 (bom é abaixo de 0,1) |
| Desempenho (Emil, `animation-performance` e `improve-animations`) | Maior intervalo entre quadros em cada troca de aba, versão 0.2.3 contra o redesign, no Chromium sem janela (desenho por software, mais lento que o PC dela com placa de vídeo); liga-e-desliga de cada recurso para achar a causa | **Duas regressões achadas e corrigidas:** (1) o gradiente da faixa no cartão alto da logo fazia a Minha conta travar ~320 ms ao abrir (`b1e451b`); (2) a sombra de duas camadas em todo cartão e botão deixava as trocas até ~3x mais lentas: virou uma camada (`8d95c92`), junto com blocos menores na chegada da tela e o fundo fixo em camada própria. Agora as trocas ficam no nível da 0.2.3 (~18–60 ms), menos a **primeira** abertura da Minha conta (~90–160 ms, na 0.2.3 ~50 ms). A `review-animations` pedida não existe entre as skills instaladas; usei a `improve-animations` no lugar (nada além disso) |
| Quebrar a interface (Emil) | Nomes e produtos enormes, valor de R$ 12.345,67 (repetido depois da mudança do selo, nos dois temas) | Nenhuma rolagem lateral; nomes longos quebram dentro da coluna deles. O medidor acusa 8 px a mais no topo de todo cartão, mas é a setinha de minimizar encaixada no recuo do cartão de propósito (desde a 0.2.3): ela termina em 312 px e o cartão em 321, nada sai dele |
| Contraste (acessibilidade) | Cada texto visível contra o fundo real, 4 telas × 2 temas | Todos ≥ 4,5:1 (títulos grandes ≥ 3:1). O medidor acusou 4,0 no "Centralizar" (escuro), mas ele usou a cor da faixa do alto do cartão; o botão fica 451 px abaixo, sobre o fundo liso, onde dá 6,35:1 |
| Foco do teclado | Regra geral `:focus-visible` | Vale para tudo, inclusive o que é novo |
| Impeccable `audit` e `polish` | Revisor separado, capturas das 5 telas nos 2 temas | Nota ~18/20. Corrigidos: seletor de tema encostando no palco em 150%, faixa da ficha cortando a bolinha, título fora do centro na faixa da Minha conta, palavra sozinha na última linha (`8d95c92`). "Cartões dentro de bandeja" acusado pelo detector é a própria direção |
| Acessibilidade e usabilidade (`audit-as-a11y-eng`, `audit-as-ux-eng`, `web-design-guidelines`) | Revisor separado, lendo o diff do redesign | A11y: nada a corrigir (estado "gravando" sempre some, rodinha escondida do leitor de tela, ordem do Tab certa). UX: o item da lista de clientes subia e fugia do cursor, e um aperto perto da borda podia não abrir a ficha: não sobe mais. Guias: a frase cursiva ficava recortada nas pontas depois da animação: corrigido (`8d95c92`) |
| Modo claro mais vivo (depois do teste do Johan no programa) | Ele achou o claro apagado e trouxe 5 ideias. Comparei em imagem: como estava, as ideias ao pé da letra e uma proposta | **Causa:** o fundo, as bandejas e os cartões eram quase igualmente claros ("branco sobre branco"). **Aplicado:** fundo creme mais quente e mais fundo (#F6E9DD), bandejas em pastel mais forte com borda na própria cor, sombra dos cartões um pouco mais marcada, aba atual e sol/lua em rosa cheio com texto marrom-escuro, linha da tabela sob o mouse mais visível, faixas da Minha conta com mais cor, e "Arquivar" de pedido não quitado em cinza legível (era rosa desbotado com letra branca; continua bloqueado igual). **Não aplicado, e por quê:** cartões brancos com borda colorida (tirava a cor e deixava ainda mais branco), texto mais escuro (já tinha contraste de sobra), "Imprimir relatório" em rosa cheio (disputaria com o botão principal), gradiente no topo (pesa para desenhar). O escuro e a impressão não mudaram. Contraste conferido nos dois temas, sem avisos |
| Segunda rodada de animações (pedido do Johan) | Avaliei a lista dele: 4 aceitas, 2 mudadas, 3 recusadas com o motivo, mais 3 minhas. Conferido no Chromium sem janela | **Feitas:** brilho do cartão ao chegar na coluna nova, confeitos ao chegar em Entregue, "Pago" com estalo e marquinha desenhada, sol/lua girando, costura andando na troca de aba, números de Vendas correndo do valor antigo ao novo (só quando mudam), formulário da Entrada em sequência, confeitos da vitrine flutuando (só na Entrada), "+" girando. **Recusadas:** bolinhas com desfoque se mexendo sem parar, selo mexendo com o mouse, linha da tabela subindo, cascata ao filtrar. Teste de interrupção, contraste nos 2 temas e console continuam limpos; troca de abas ~17–48 ms, no nível da 0.2.3. A opção do Windows de efeitos de animação foi ligada pelo Johan, mas o programa anima de qualquer jeito (decisão anterior) |
| Testes automáticos | `package.json` | O projeto não tem script de teste nem de lint (só `tauri`): a conferência das funções foi pelas interações acima e pela lista "O que você deve testar" |
| Console | Percurso completo no código final: Entrada, login, as 4 abas, tema 2×, editor da logo (setas e Centralizar), ficha de uma cliente | Sem erros do programa (só o `favicon.ico` que o navegador de teste pede sozinho; no programa ele não existe). O aviso de "transição pulada" foi silenciado em `9c4e1b0`. O editor da logo segue funcionando depois da mudança nos cartões da Minha conta |

## O que falta

Nada do pedido. Falta só você testar no programa de verdade (lista abaixo) e decidir se junta na `main`.

## Resumo do que mudou

**A cara nova: "a mesa de doces da festa infantil".** Cada área do programa é uma bandeja da sua cor pastel (lilás, rosa, pistache, menta, manteiga), cada pedido é uma forminha branca pousada nela, e o texto é marrom-brigadeiro. O fundo é creme, com um poá bem fraquinho e alguns "confeitos" parados. A costura rosa tracejada, as fontes Fredoka (títulos) e Figtree (texto) e a logo continuam. No tema escuro, as bandejas viram tons fundos das mesmas cores.

**Por tela:**
- **Entrada:** um palco com duas metades. À esquerda a vitrine colorida, com a logo num pratinho e a frase "Bem-vinda ao ateliê" escrevendo-se na letra cursiva (Style Script). À direita o formulário, igual ao de antes.
- **Vendas:** os cinco números viram bandejas coloridas, cada uma com sua bolinha de cor (Materiais ganhou o manteiga). A tabela ganhou sombra e as linhas se destacam ao passar o mouse.
- **Produção:** cada coluna é uma bandeja da cor da etapa. "Avançar" e "Arquivar" viraram o botão cheio, e "Voltar" ficou de contorno. O selo do prazo fica embaixo do nome. Enquanto o banco grava, o cartão mostra: contorno rosa, ponteiro de espera e uma rodinha no lugar do ícone do botão apertado.
- **Clientes:** a lista fica numa bandeja lilás e chega uma cliente depois da outra (só na primeira vez). Cada item ganha sombra e cor ao passar o mouse, e a setinha aponta para a ficha. A ficha tem uma faixa rosa no alto.
- **Minha conta:** duas colunas em janela larga, e cada cartão com uma faixa da sua cor no alto.

**Movimento:** a tela que abre chega subindo de leve (240 ms, um bloco depois do outro). A troca de tema passa de uma cor para a outra suavemente. Os botões afundam um pouquinho ao clicar, e as janelas chegam com um leve crescer. Os deslizes de 450 ms que você pediu continuam iguais. "Materiais" e "Ver medidas" ganharam uma setinha que gira ao abrir.

**Janela:** o tamanho mínimo caiu de 960×600 para 860×460, para caber num notebook com o Windows em 125% ou 150%.

**O que NÃO mudou:** nenhuma regra de negócio, nada no Supabase, nenhuma função, id ou texto de botão (o único texto novo é a frase de boas-vindas da Entrada). A impressão (recibo, ficha, relatório) sai igual a antes. Nenhuma dependência de programa foi instalada; só a fonte Style Script foi baixada (OFL, com a licença junto).

## O que você deve testar

Rode o programa a partir da branch (`npm run tauri dev`, com o programa instalado fechado) e confira:

1. **Entrada:** a frase "Bem-vinda ao ateliê" aparece com acento e com a letra cursiva. Entre com a conta e confira o tema claro e o escuro (botões sol/lua no canto).
2. **Tema:** clique sol/lua várias vezes bem rápido. Deve terminar no último clicado, sem piscar branco. A barra de título do Windows também acompanha.
3. **Produção:** clique "Avançar" e "Voltar" em um pedido. O cartão desliza, e a rodinha aparece por um instante no botão. Clique várias vezes bem rápido: grava uma vez e o cartão não pula. Arraste um cartão de uma coluna para outra. Abra e feche "Materiais" e minimize/expanda um cartão.
4. **Vendas:** os cinco números nas bandejas coloridas, os filtros de data, ordenar a tabela, "Recibo" e "Imprimir relatório". **A impressão deve sair igual a antes.**
5. **Clientes:** a lista chega em sequência, a busca filtra na hora (sem animar), e a ficha da cliente, "Adicionar criança" e "Ver medidas" funcionam.
6. **Minha conta:** duas colunas, com o cartão "Cópia de segurança" e a versão na direita (no teste do navegador eles não aparecem). Escolha e ajuste uma logo, depois salve.
7. **Tamanhos:** mude a escala do Windows para 125% e depois 150% (Configurações → Sistema → Tela), e diminua a janela até o mínimo. Nada deve ficar cortado nem com rolagem para o lado. Em 150%, veja se a janela abre maior que a tela. Se abrir, me peça a opção de abrir maximizada.
8. **Novo pedido / Nova cliente:** as janelas abrem com o leve crescer, e o Esc fecha.
9. **Velocidade:** troque de aba várias vezes e abra a Minha conta logo depois de entrar. Se alguma troca der um engasgo visível, me avise. No teste sem placa de vídeo, a primeira abertura da Minha conta ainda é um pouco mais lenta que antes (~90–160 ms contra ~50 ms); no PC dela, com placa de vídeo, deve ser menos.
10. **Modo claro novo:** o fundo creme, as bandejas mais coloridas, a aba atual em rosa cheio. Veja se ficou vivo sem cansar a vista, e se o "Arquivar" de um pedido entregue e ainda não quitado aparece cinza.
11. **Animações novas:** avance um pedido até Entregue (brilho e confeitos; use um pedido de teste e depois clique em Voltar), troque de aba (a costura anda), troque o tema (o sol/lua gira), mude o período em Vendas (os números correm) e abra o programa de novo (a tela de Entrar chega em sequência). O "Pago" com estalo só dá para ver quitando um pedido de verdade: não precisa testar esse se não houver um pedido para quitar.

Se algo estiver estranho, anote a tela, o tema e o tamanho da janela.
