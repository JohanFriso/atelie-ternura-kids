# Redesign Visual Completo — Ateliê Ternura Kids

> Prompt do Johan (colado no chat em 10/12/2026), guardado aqui para retomar o trabalho se a conversa for resumida. Regras da execução noturna (mesmo dia): veja o fim deste arquivo e o PROGRESSO_REDESIGN.md.

Atue como um **Senior Product Designer, UI/UX Specialist e Senior Frontend Engineer**, com experiência em interfaces premium, Design Systems, microinterações, motion design e aplicações desktop modernas.

Sua missão é realizar uma transformação visual abrangente na aplicação **Ateliê Ternura Kids**, elevando sua qualidade estética e sua experiência de uso ao padrão de um produto comercial.

Não quero apenas trocar cores, arredondar botões ou adicionar animações. Quero uma evolução real da linguagem visual, com identidade própria, personalidade, profundidade, consistência e atenção aos mínimos detalhes.

A aplicação já possui funcionalidades implementadas. O objetivo desta tarefa é aprimorar a interface e a experiência visual, **preservando integralmente as regras de negócio e o comportamento funcional existente.**

---

## 0. Contexto técnico do projeto

- É um **programa de Windows feito com Tauri**. As telas rodam no **WebView2 (motor do Chromium)**, então recursos modernos de CSS (View Transitions, `color-mix()`, `backdrop-filter`, `@property`) funcionam, e não é preciso se preocupar com outros navegadores.
- Os dados e o login ficam no **Supabase**.
- O plano original do sistema está no **PLANO.md**. Leia-o para entender o que cada tela faz.
- O programa é usado **somente no computador** (não há versão para celular), por uma pessoa que não é da área de tecnologia, num **PC simples**. Clareza e desempenho vêm antes de efeitos.
- Antes de começar, **crie uma branch no git** (ex.: `redesign-visual`) e faça commits ao fim de cada etapa, para que qualquer mudança possa ser desfeita.

---

## 1. Referências visuais e identidade da marca

As referências estão na pasta **`referencias/`** do projeto (nome "aplicacao atelie"):

- **5 capturas de tela** da aplicação atual: login, painel de vendas, controle de produção, cadastro e listagem de clientes.
- **1 imagem com a paleta de cores** da identidade visual.

Analise todas antes de começar. Elas representam a identidade atual: evolua a partir dela, sem descaracterizar o Ateliê Ternura Kids. Use os prints como referência de identidade, não como limite de criatividade.

A aplicação deve transmitir:

- Delicadeza.
- Acolhimento.
- Criatividade.
- Organização.
- Profissionalismo.
- Personalidade.
- Um ambiente infantil sofisticado, sem parecer excessivamente infantilizado.

**Importante:** não quero uma interface genérica de dashboard administrativo. Quero uma aplicação com identidade própria, que pareça ter sido projetada com cuidado para uma marca real.

### Paleta de cores

Utilize a seguinte paleta como ponto de partida:

| Cor | Código | Aplicação |
|---|---|---|
| Rosa pastel/chiclete | `#F49DC0` | Ações principais, destaques e estados ativos |
| Verde-água/menta | `#95F4DB` | Indicadores positivos e elementos secundários |
| Verde pistache | `#BBE073` | Destaques complementares e status |
| Amarelo manteiga | `#FFF7C4` | Superfícies claras e detalhes decorativos |
| Marrom quente | `#885F32` | Elementos da identidade da marca |

Para a lavanda, escolha um tom harmônico com as demais cores.

Não é necessário usar todas as cores em todos os componentes. Estabeleça uma hierarquia cromática clara e evite excesso de cor.

**Atenção ao contraste:** os tons pastel não têm contraste suficiente para texto sobre fundo claro. Use-os em superfícies, preenchimentos, badges e destaques. Para texto, use tons escuros derivados da paleta (como variações mais escuras do marrom). Todo texto deve atingir contraste mínimo de 4.5:1 nos dois temas.

### Tipografia

Utilize como referências:

- **Rencana:** títulos expressivos e elementos de identidade.
- **Intro Script Light:** detalhes decorativos e pequenos elementos de personalidade, nunca em textos funcionais.
- **Sans-serif:** informações funcionais, formulários, tabelas, métricas e textos gerais. Use algarismos tabulares (`font-variant-numeric: tabular-nums`) em valores monetários e tabelas.

Verifique se as fontes estão no projeto. Como é um programa de desktop, **as fontes devem ficar embutidas localmente** (arquivos `.woff2` dentro do projeto), não carregadas de um link externo. Se alguma fonte não estiver disponível ou não tiver licença de uso, me avise e proponha a alternativa mais próxima.

A legibilidade deve prevalecer sobre a decoração.

---

## 2. Construção de um Design System completo

Antes de modificar as telas individualmente, estabeleça um Design System centralizado, registrado num **DESIGN.md** e implementado em tokens (variáveis CSS).

Crie tokens reutilizáveis para: cores, tipografia, espaçamentos, bordas, raios de arredondamento, sombras, gradientes, estados de interação, transições (durações e curvas de easing), elevação das superfícies, camadas e profundidade.

Organize os tokens de forma que futuras alterações na identidade possam ser feitas num só lugar.

### Temas claro e escuro

A aplicação já possui um alternador de tema. Quero uma evolução significativa nos dois modos.

**Modo escuro:** fundos profundos e quentes; nada de preto puro ou superfícies sem personalidade; diferentes níveis de profundidade entre fundo, navegação, cards, modais e campos; gradientes sutis e iluminação difusa; contraste adequado entre textos e superfícies.

**Modo claro:** tons cremosos e branco quente; variações suaves de amarelo manteiga, rosa e marrom; sombras delicadas; sem fundos brancos excessivamente brilhantes; excelente legibilidade.

A troca de tema deve ser suave e consistente em toda a aplicação, sem flashes, elementos temporariamente ilegíveis ou componentes que fiquem para trás.

---

## 3. Fundos, superfícies e profundidade visual

Quero abandonar a aparência chapada das superfícies atuais.

Explore recursos como: gradientes multicamadas; manchas orgânicas de iluminação difusa; orbs decorativos discretos e **estáticos**; texturas sutis inspiradas em tecidos, costura e elementos de ateliê; sombras coloridas controladas; bordas translúcidas; backdrop blur, somente quando realmente apropriado; diferentes níveis de elevação.

Os elementos decorativos devem ficar em segundo plano e nunca prejudicar a leitura de tabelas, formulários, valores ou informações importantes.

Evite o uso indiscriminado de glassmorphism. Lembre que blur e sombras grandes pesam em placas de vídeo simples: use com moderação.

---

## 4. Motion Design e microinterações

Quero que a aplicação transmita fluidez e responsividade, com animações que tenham propósito e sem movimentos exagerados.

**Implementação:** se o projeto não tiver uma biblioteca de animação, prefira **transições CSS e a Web Animations API**. Não instale Framer Motion, GSAP ou similares sem justificar a necessidade antes. Anime preferencialmente `transform` e `opacity`.

### Animações desejadas

**Entrada de elementos:** fade-in com deslocamento vertical discreto; entrada escalonada de cards; transições suaves ao carregar listas; animações discretas ao abrir modais e gavetas.

**Hover:** elevação suave dos cards; realce de bordas; mudanças sutis de luminosidade; feedback visual nos itens interativos.

**Botões:** feedback ao pressionar; pequena alteração de escala; transições de cor e sombra; estados de carregamento bem definidos (salvar no Supabase leva um instante).

**Navegação:** transições suaves entre páginas; destaque animado da aba selecionada; alternância fluida entre temas.

**Produção:** feedback visual ao avançar ou retornar pedidos; transições coerentes entre colunas; destaque dos pedidos alterados; atualização visual clara dos estados; cliques rápidos e repetidos em ◀ ▶ não podem fazer a animação pular, travar ou ignorar cliques.

**Vendas:** animações discretas nos indicadores; hover nas linhas da tabela; feedback ao aplicar filtros.

**Clientes:** entrada escalonada dos cartões; feedback ao pesquisar; transições suaves ao adicionar ou atualizar clientes.

Respeite `prefers-reduced-motion` e evite animações contínuas que consumam recursos sem necessidade.

---

## 5. Redesign individual das telas

Todas as telas devem compartilhar a mesma identidade visual, com composições adequadas à finalidade de cada uma. A tela de login pode ser mais expressiva. As telas de trabalho (vendas, produção, clientes, conta) devem priorizar clareza, leitura rápida e precisão, e a personalidade da marca aparece nos detalhes.

### 5.1. Login / Entrar
Transforme a tela de login numa entrada acolhedora e memorável. Explore: fundo com gradientes orgânicos; elementos decorativos discretos; card de login com profundidade; melhor apresentação da logo; campos com estados de foco elegantes; botão principal com destaque visual; microinterações nos campos e no botão; equilíbrio entre elementos decorativos e conteúdo. Não altere o processo de autenticação.

### 5.2. Vendas
Quero um dashboard financeiro visualmente mais sofisticado. Aprimore: cards de faturamento, lucro, materiais, vendas e valores a receber; hierarquia visual dos indicadores; diferenciação cromática dos KPIs; apresentação dos valores monetários; filtros de período; histórico de vendas; badges de status; botões de impressão e ações; estados vazios e resultados de pesquisa. A tabela precisa ser extremamente legível, organizada e agradável de usar. Se houver espaço, explore indicadores visuais e elementos gráficos **sem inventar métricas nem alterar os cálculos existentes.**

### 5.3. Controle de Produção
Esta é uma das telas mais importantes visualmente. O fluxo de produção deve ser fácil de acompanhar e muito bem apresentado. Aprimore: cabeçalhos das colunas; cards dos pedidos; identificação dos clientes; prazos de entrega; indicadores de atraso e pontualidade; valores totais e valores pendentes; informações sobre materiais; ações de avançar e voltar; estados de pedido quitado; ações de arquivamento, se existirem. As colunas Aprovados, Em Produção, Finalizado e Entregue devem ter identidade visual coerente, com cores distintas da paleta. Os cards precisam de hierarquia clara, sem excesso de informações competindo pela atenção.

### 5.4. Clientes
Aprimore a listagem e o gerenciamento de clientes. Explore: cards mais sofisticados; avatares com iniciais; cores variadas da identidade; barra de pesquisa mais elegante; melhor organização de nome e telefone; indicadores de quantidade de crianças; estados de hover; estados vazios; melhor apresentação da navegação entre clientes. A interface deve facilitar encontrar e identificar os clientes.

### 5.5. Minha conta
Desenvolva uma apresentação consistente com o restante da aplicação. Organize adequadamente o que existir hoje entre: informações pessoais; dados da conta; informações do ateliê; preferências; configurações disponíveis; ações de gerenciamento da conta. Não invente funcionalidades. Trabalhe só com os recursos que existem atualmente.

---

## 6. Tamanhos de janela, acessibilidade e qualidade de uso

O redesign não pode funcionar só na resolução dos prints. Considere: monitores desktop; notebooks; janelas pequenas e redimensionamento da janela do Tauri (defina um tamanho mínimo de janela adequado, se ainda não houver); diferentes escalas de exibição do Windows (100%, 125%, 150%).

Garanta: contraste adequado; estados de foco visíveis; navegação por teclado; labels apropriados; áreas de clique confortáveis; respeito à preferência de movimento reduzido; nenhuma rolagem horizontal acidental; hierarquia visual consistente; layout estável com dados reais: nomes muito longos, listas vazias, valores grandes.

---

## 7. Performance e qualidade da implementação

A qualidade visual não pode comprometer o desempenho. Antes de adicionar bibliotecas, verifique o que já existe no projeto. Não instale dependências desnecessárias.

Evite: animações pesadas; re-renderizações desnecessárias; efeitos de blur excessivos; gradientes e sombras exagerados; CSS duplicado; componentes visualmente inconsistentes; soluções improvisadas para problemas de layout.

Reaproveite componentes existentes sempre que fizer sentido. Se necessário, refatore para estabelecer uma arquitetura visual consistente. Mantenha a separação entre lógica de negócio, componentes e apresentação.

**Padrão de código:** código limpo, seguindo boas práticas, com comentários em português explicando cada parte. Ao fim de cada etapa, explique de forma resumida o que foi alterado e por quê.

**Regra fundamental:** nenhuma funcionalidade existente pode ser removida, quebrada ou ter seu comportamento alterado para facilitar o redesign.

---

## 8. Skills que devem ser usadas

- **Impeccable** (skill principal): Etapa 1 `/impeccable init` (PRODUCT.md) e `/impeccable document` (DESIGN.md); Etapa 2 `/impeccable shape`; Etapa 3 `/impeccable` (login no modo expressivo; telas de trabalho no modo "Operate"); Etapa 4 `/impeccable critique`, `/impeccable audit` e `/impeccable polish`. Se a skill `frontend-design` estiver instalada, não usar em paralelo.
- **Emil Kowalski** (animação): Etapa 2 `/emil:find-animation-opportunities`; Etapa 3 `/emil:animate`, `/emil:choreograph` (entradas escalonadas e mudança de pedidos entre colunas), `/emil:interrupt-ui` (cliques rápidos em ◀ ▶); Etapa 4 `/emil:review-animations`, `/emil:animation-performance`, `/emil:break-ui`, `/emil:fix-layout-shift`.
- **Revisão complementar** (se disponíveis): `audit-as-ux-eng`, `audit-as-a11y-eng`, `web-design-guidelines`.
- Regras: usar o que já existe no projeto; não forçar animação onde não agrega; não deixar as skills descaracterizarem a identidade; em conflito, priorizar os requisitos e a identidade do Ateliê.

---

## 9. Metodologia de execução

Trabalhe em etapas. **Ao fim das Etapas 1 e 2, pare e espere a minha aprovação antes de implementar.**

- **Etapa 1 — Inspeção e diagnóstico** (ler PLANO.md e as referências, stack, arquitetura, estilos, componentes compartilhados, temas, bibliotecas de animação, fontes, inconsistências, limitações; `/impeccable init` e `/impeccable document`; diagnóstico objetivo).
- **Etapa 2 — Planejamento visual** (`/impeccable shape` e `/emil:find-animation-opportunities`: direção artística, Design System e tokens, tipografia, fundos/superfícies/sombras/gradientes, componentes reutilizáveis, padrões de animação, regras dos temas; atualizar o DESIGN.md).
- **Etapa 3 — Implementação** (primeiro a base compartilhada — tokens, componentes, temas — depois cada tela; implementação efetiva; um commit por tela concluída).
- **Etapa 4 — Revisão e validação** (rodar a aplicação; verificar todas as telas; tema claro; tema escuro; principais interações; tamanhos de janela e escalas; skills de revisão; erros no console; funcionalidades existentes; corrigir problemas). Não considerar concluído só porque compila.

---

## 10. Critérios de aceitação

Todas as telas com identidade visual consistente; personalidade preservada; modos claro e escuro completos; estados de interação bem definidos; animações suaves, funcionais e interrompíveis; sem inconsistências de espaçamento, tipografia ou cores; layout adaptado a diferentes tamanhos de janela; todo texto com contraste mínimo de 4.5:1; funcionalidades existentes funcionando; sem dependências desnecessárias; desempenho adequado num PC simples.

---

## 11. Direção criativa final

Liberdade criativa para propor soluções melhores, respeitando a identidade da marca e os requisitos funcionais. Inspiração em produtos com acabamento de alto nível: design editorial delicado, interfaces modernas, cores pastel bem trabalhadas, profundidade visual, motion design sofisticado, componentização consistente, excelente legibilidade.

**Quero que alguém abra o Ateliê Ternura Kids e perceba imediatamente que existe cuidado, personalidade e qualidade em cada detalhe da interface.**

---

## Regras da execução noturna (mensagem do Johan, 10/12/2026)

- Ignorar as pausas para aprovação: tomar a decisão mais razoável, registrar o motivo e seguir.
- Trabalhar só na branch `redesign-visual`, com commit ao fim de cada etapa e de cada tela. Nunca push, merge na main, reset --hard, force push, nem apagar arquivos fora do escopo do redesign.
- Não alterar nada no Supabase (tabelas, regras, dados, autenticação) nem a lógica de negócio. Só visual.
- Não instalar dependências novas sem necessidade; se instalar, registrar o motivo.
- Fontes: se Rencana ou Intro Script não estiverem no projeto, usar a alternativa gratuita mais próxima e anotar.
- Manter o PROGRESSO_REDESIGN.md sempre atualizado (feito, decisões e porquês, o que falta, problemas). Se a sessão for interrompida ou resumida, ler esse arquivo para retomar.
- Se travar, anotar no PROGRESSO_REDESIGN.md e seguir para a próxima parte.
- Só concluir depois da Etapa 4. No final: resumo do que mudou e lista do que o Johan deve testar, no PROGRESSO_REDESIGN.md.
