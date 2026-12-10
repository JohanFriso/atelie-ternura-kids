# Progresso do redesign visual

Diário do redesign pedido no [PROMPT_REDESIGN.md](PROMPT_REDESIGN.md). Branch: `redesign-visual` (nunca push, nunca merge na main). **Para retomar:** ler este arquivo inteiro, depois o DESIGN.md (seção "Direção nova") e o `git log --oneline` da branch. A direção completa, com o "contrato" do Impeccable, está em `.impeccable/surfaces/src-index-html.md`.

## Situação agora

- [x] Etapa 1 — Inspeção e diagnóstico (commit `fd20862`)
- [x] Etapa 2 — Planejamento visual
- [x] Etapa 3 — Implementação: base `15f3318`, Entrada `377579d`, Vendas `4c9cfa3`, Produção `4e35386`, Clientes `eb13941`, Minha conta `dc7bcdc`
- [ ] Etapa 4 — Revisão e validação
- [ ] Resumo final e lista do que testar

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

## Problemas e pendências

- **Tamanho inicial da janela** (1200×760) continua o mesmo. Num notebook 1366×768 com o Windows em 150%, ela abre maior que a tela (dá para maximizar; o mínimo novo, 860×460, cabe). Não mudei porque o tamanho inicial foi escolha sua; se quiser, dá para abrir maximizada (`"maximized": true` no `tauri.conf.json`).
- No navegador de teste a captura de tela às vezes sai "atrasada" (mostra um quadro de antes): o painel fica em segundo plano. Conferi as posições pelo código (getBoundingClientRect), não só pela imagem.

## O que falta

- Etapa 3: base (tokens, fontes, temas, botões, campos, cartões, fundos, movimento) → Entrada → Vendas → Produção → Clientes → Minha conta, um commit por parte.
- Etapa 4: rodar, conferir os dois temas, tamanhos e escalas, interações e console; revisões (Impeccable e Emil); corrigir; reescrever o DESIGN.md.
- Resumo final e lista do que testar (no fim deste arquivo).
