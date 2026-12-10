---
version: 1
slug: "src-index-html"
primary_target: "src/index.html"
related_targets: []
---

# Programa do ateliê (src/index.html): todas as telas

Modo: Operate (Entrada/login com um pouco mais de expressão). Pessoa: a dona do ateliê, num notebook Windows simples, várias vezes por dia. Tarefa: registrar e acompanhar pedidos, vendas e clientes sem errar. Restrições: CSP só 'self', nada da internet, impressão sempre clara, nenhuma regra de negócio muda.

## Candidatos (ordem de ressonância, rodada sem ninguém para responder: vale o sorteado, #6)
1. O caderno do ateliê (papel pautado, fita crepe, lápis): a metáfora literal da frase-guia; gasta só um lugar.
2. Cartela de aviamentos do armarinho (botões costurados em cartão, carretéis em fila, etiqueta de preço).
3. Molde de revista de costura (linhas coloridas por tamanho, setas do fio, marcas de encaixe).
4. Etiqueta de papel kraft com cordão e etiqueta tecida da roupa.
5. Colcha de retalhos (blocos de tecido por família de cor, pesponto entre eles).
6. **Mesa de doces de festa infantil** (bandejas por cor, forminhas de papel, docinhos em fileira, toalha de poá) — SORTEADO.
7. Caixa de presente de loja infantil (papel de seda, fita de cetim, tag amarrada).

Desafiantes (todos recusados nos dois eixos, identificação e clareza, numa tela de trabalho para esta pessoa):
- Carteira de passagens (jet-age): recusado; guardado: "nada some, cancela" — venda cancelada vira um selo-carimbo consistente.
- Fólio botânico: recusado; guardado: mesma escala e mesmo chão em todas as etapas — as 4 colunas iguais, a etapa só muda a cor.
- Feed vertical de vídeo: recusado; guardado: o próximo já esperando — a etapa seguinte nomeada no botão Avançar.
- Specimen bitmap (Emigre): recusado; guardado: uma face repetida em degraus claros — escala de tipo rígida.
- Specimen em grade (Crouwel): recusado; guardado: a grade é a armação — um ritmo só de espaçamento (múltiplos de 4 px).
- Datamatics (Ikeda): recusado; guardado: números em colunas tabulares — todo valor em reais com algarismos tabulares.

## Direction contract
THESIS: o programa é a mesa de doces do ateliê: cada área de trabalho é uma bandeja da sua cor pastel, cada pedido é uma forminha branca em cima dela, e o marrom-brigadeiro é a tinta. Recusa o painel cinza com um rosa de destaque e os cartões brancos chapados sobre creme.
OWN-WORLD: chão manteiga clarinho com tecido de poá bem fraco e "confeitos" (orbes pastel parados, gradiente radial, sem blur) nos cantos; bandejas tingidas rosa / lilás / pistache / menta por etapa; cartões brancos com sombra quente colorida e borda que sobe ao passar o mouse; botão principal framboesa (#B83A72) cheio, contorno rosa para o secundário; costura rosa tracejada sob a barra; Fredoka nos títulos e números, Figtree no texto, Style Script só como enfeite grande na Entrada. Escuro = festa à noite: cacau-ameixa, bandejas tingidas escuras, confeitos com brilho baixo.
STORY: ela abre, vê de relance em que bandeja está cada vestido, avança um pedido com um clique e vê o cartão deslizar para a próxima bandeja; nas vendas lê os números grandes; nunca perde onde está.
FIRST VIEWPORT: barra branca presa no alto (logo à esquerda, abas com marcador rosa deslizante, sol/lua), costura rosa embaixo; título da tela em Fredoka com o botão principal à direita; abaixo, as 4 bandejas da Produção lado a lado (2 abaixo de 1100 px), cabeçalho pastel cheio com contagem; o botão Avançar (cheio) é a ação principal de cada cartão.
FORM: mesa de doces de festa infantil, posição 6 da lista; seed:765b197d91c47741.
SIGNATURE: o poá (bolinhas do tecido de vestido infantil e da toalha da festa) como textura dos chãos, e a forminha: o cartão que pousa na bandeja nova com o deslize de 450 ms.
MOTION: entradas curtas (opacidade + 6–8 px) escalonadas ao trocar de tela; aperto (scale .97) em todo botão; elevação ao passar o mouse só no que é clicável; estado "salvando" visível no cartão; troca de tema por crossfade sem flash; deslizes de 450 ms mantidos (pedido do Johan).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
