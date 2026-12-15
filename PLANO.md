# Plano – Sistema do Ateliê

7 de dezembro de 2026

## Visão geral

Um programa para computador (Windows), gratuito e de uso pessoal, para o ateliê de vestidos infantis da minha mãe, inspirado no Gestão Arteira Pro ERP, mas bem mais enxuto. A primeira versão tem 5 módulos: login, dashboard de vendas, controle de produção, clientes (mães e crianças) e minha conta.

Ficam fora desta versão: assinatura e cobrança, calculadora de precificação e orçamentos, estoque de insumos, despesas do ateliê, região/moeda, backup em planilha, chat de ajuda, vídeos tutoriais e pop-ups de promoção. As três primeiras estão guardadas no arquivo IDEIAS_POSSIVEIS.md.

## 1. Login de acesso

Login com e-mail e senha. Não existe tela de cadastro: a conta da minha mãe é criada por mim direto no painel do Supabase. Também não há código por e-mail, assinatura, plano nem teste grátis.

- Tela de login com e-mail, senha e botão "Entrar".
- A sessão fica salva no computador, então ela não precisa digitar a senha toda vez que abrir o programa.
- Esqueceu a senha: eu troco pelo painel do Supabase.
- Botão "Sair" em Minha Conta.

## 2. Dashboard & Vendas

Mantém o dashboard do Gestão Arteira quase inteiro: indicadores do período, histórico de vendas, recibo e relatório para imprimir.

- **Filtro por período** (de / até), que já abre no mês atual.
- **Imprimir relatório** do período filtrado.
- **Indicadores:**
  - Faturamento: tudo que foi recebido no período (entradas e quitações).
  - Lucro: valor das vendas menos o custo dos materiais de cada pedido.
  - Quantidade de vendas.
  - A receber: soma do que falta pagar nos pedidos em aberto.
- **Histórico de vendas:** data, mãe (cliente), criança (ou "Própria cliente", quando o pedido é dela mesma), produto, forma de pagamento, quantidade, valor total e status (ativa ou cancelada).
- **Recibo** de cada venda para imprimir ou salvar em PDF, com a logo e o nome do ateliê.
- **Cancelar venda**, com confirmação antes.

O indicador "Patrimônio em insumos" sai, porque depende do estoque, que não entra nesta versão.

## 3. Controle de Produção

Quadro com 4 colunas por onde cada pedido passa, da esquerda para a direita. No topo aparecem o total de pedidos e quantos estão atrasados.

1. **Aprovados** – pedido fechado com a cliente, ainda não começou.
2. **Em Produção** – sendo costurado.
3. **Finalizado** – pronto, esperando a entrega.
4. **Entregue** – já está com a cliente.

Cada cartão mostra:

- Mãe e criança, com o botão **Ver medidas**, que abre a ficha de medidas da criança para consulta. Quando o pedido é da própria cliente (uma adulta), o cartão mostra o nome dela, a frase "Pedido da própria cliente", e o **Ver medidas** abre a ficha dela.
- Produto, quantidade e valor total.
- **Falta pagar: R$ X**, com o botão "Marcar como quitado". Quando zera, aparece "Pago".
- Prazo de entrega e selo automático: Entrega hoje, No prazo ou Atrasado.
- **Materiais comprados para este pedido:** lista com nome e valor de cada material, e o total gasto em materiais no fim.
- Botão de WhatsApp para a mãe.
- Botões **Voltar** e **Avançar** para mudar o pedido de coluna; também dá para **arrastar o cartão** até a coluna desejada.
- Botão para imprimir o cartão (ficha do pedido).
- Botão **Excluir** (com confirmação), para apagar de vez um pedido lançado por engano, junto com os pagamentos e os materiais dele. Não é o "Cancelar venda" da tela de Vendas, que mantém o registro.

Saem do cartão: tipo de entrega (Loja / MotoUber / Correios), endereço e o botão de copiar endereço.

## 4. Clientes: mães e crianças

O cadastro é feito em dois níveis: primeiro a mãe, depois as crianças dela. Uma mãe pode ter várias crianças. Quando a cliente é uma adulta atendida por ela mesma, ela não precisa de criança nenhuma: o pedido pode ser da própria cliente (seção "Novo Pedido").

**Cadastro da mãe**

- Nome da mãe
- Telefone / WhatsApp da mãe
- **Ficha de medidas da própria cliente** (opcional, para quando a dona do ateliê atende também adultas; pedido do Johan em 09/12/2026): a mesma ficha da criança, com as cinco peças (Vestido, Blusa, Calça, Short e Saia) e sem Menina/Menino. Começa sem nenhuma peça marcada, e só aparece na ficha da cliente quando há alguma medida.

**Cadastro de cada criança** (dentro da ficha da mãe)

- Nome da criança.
- **Menina ou Menino:** escolha obrigatória, sem nenhuma opção já marcada. Ela decide qual ficha de medidas aparece, igual às duas folhas de papel que a minha mãe usa hoje (a rosa, de meninas, e a azul, de meninos).
- **Ficha de medidas**, com os mesmos nomes do papel ("Tm" é tamanho e "Circ" é circunferência). Tudo em centímetros, com uma casa decimal (ex.: 52,5). Nenhuma medida é obrigatória: só o nome e Menina/Menino são.
  - **Vestido** (só menina): Busto, Cintura, Circ braço, Tm manga, Corpinho, Costas, Tm saia, Quadril, Circ pescoço e Punho.
  - **Blusa** (menina e menino): Busto, Cintura, Circ braço, Circ pescoço, Tm manga, Tm blusa, Costas, Manga longa e Punho.
  - **Calça / Short / Saia** (menina; o menino não tem a Saia): Cintura, Quadril, Comprimento, Circ coxa, Gancho costa e Gancho frente.
  - Cada peça tem a sua caixinha (Vestido, Blusa, Calça, Short e Saia; no menino só Blusa, Calça e Short). Marcar a caixinha mostra o bloco de medidas daquela peça. Vestido e Blusa ficam separados, como no papel, então o Busto aparece nos dois.
  - **Tipo de roupas** (pedido do Johan em 15/12/2026): a lista de roupas **não é mais fixa**. A seção "Quais peças?" virou "Tipo de roupas" e tem os botões **Criar** (uma roupa nova, com o nome e a lista de medidas dela) e **Editar** (o nome da roupa e das medidas e medidas a mais, nas 5 de sempre e nas novas). **Remover roupa e remover medida** (pedido do Johan, depois do primeiro teste) **só escondem**: nada é apagado, nem as medidas das clientes; pedem confirmação e **não deixam remover se há pedido em andamento** que usa a roupa. A roupa criada vale para todas as clientes e crianças. Detalhes na seção "Tipos de roupas" do `README.md`.
- **Anotações** da criança, em texto livre.
- **Data das medidas:** o programa guarda o dia em que as medidas foram salvas e mostra "Medidas de dd/mm/aaaa", porque a criança cresce. Medidas novas substituem as antigas; por enquanto não há histórico.

**Telas e ações**

- Lista de mães com busca por nome ou telefone, mostrando quantas crianças cada uma tem.
- Ficha da mãe: dados dela, botão de WhatsApp, as medidas dela mesma (quando houver), lista das crianças (cada uma com a sua ficha de medidas) e histórico de pedidos.
- Adicionar, editar e excluir criança; editar e excluir mãe. Para excluir a mãe, uma janela mostra os pedidos dela (todos, até os cancelados) e só exclui depois de digitar "confirmar"; a exclusão leva junto as crianças, os pedidos, os pagamentos e os materiais, e não dá para desfazer. Criança que já tem pedido não pode ser excluída sozinha.

Saem desta versão: data de nascimento, endereço e a lista de aniversariantes do mês.

## 5. Minha Conta

Só o necessário: os dados da conta e a identidade visual que aparece nos recibos e fichas.

- **Dados da conta:** e-mail de acesso e botão "Sair".
- **Identidade visual:** enviar a logo (com ajuste de zoom e posição), nome do ateliê e @ do Instagram, com botão "Salvar".

## Novo Pedido (proposta para cobrir a falta da calculadora)

No Gestão Arteira, os pedidos nascem na Calculadora, que ficou de fora. Sem ela, o sistema precisa de outro jeito de criar um pedido. A proposta é um formulário simples de **Novo Pedido**, aberto por um botão no Controle de Produção.

- Mãe (escolhida da lista de clientes) e **para quem é o pedido**: uma criança dela ou **a própria cliente** (pedido do Johan em 09/12/2026, para quando a dona do ateliê atende uma adulta, sem precisar cadastrar uma criança). Um pedido continua sendo de **uma pessoa só**. Com a cliente sem nenhuma criança, a lista só tem "A própria cliente", mas nada vem escolhido (para quem esqueceu de cadastrar a criança perceber); com uma criança só, ela já vem escolhida.
- Produto (ex.: vestido de festa) e quantidade.
- Valor total cobrado.
- Valor já pago (entrada), com um atalho "50% do total" (a entrada mais comum). O sistema calcula o "Falta pagar".
- Forma de pagamento: Pix ou Dinheiro.
- Prazo de entrega.
- Materiais comprados: adicionar linhas com nome e valor de cada material. O sistema soma o total.

Ao salvar, o pedido aparece na coluna **Aprovados** e conta no Dashboard como venda. Os materiais também podem ser adicionados ou corrigidos depois, direto no cartão.

## Modelo de dados

Uma tabela para cada tipo de informação, em vez de um único bloco com tudo como faz o Gestão Arteira. Isso evita perda de dados ao usar em mais de um aparelho.

| Tabela | Campos | Ligada a |
| --- | --- | --- |
| Ateliê | e-mail, nome do ateliê, Instagram, logo, ajuste da logo | – |
| Mães | nome, telefone, medidas dela (opcional, por peça), data das medidas | Ateliê |
| Crianças | nome, menina ou menino, medidas (por peça), anotações, data das medidas | Mãe |
| Pedidos | produto, quantidade, valor total, forma de pagamento, prazo de entrega, etapa (Aprovados → Entregue), status (ativo / cancelado), data de criação | Mãe e, se o pedido for de uma criança, a criança (sem criança = pedido da própria cliente, que usa as medidas da mãe) |
| Materiais do pedido | nome do material, valor | Pedido |
| Pagamentos | valor, data, tipo (entrada / quitação) | Pedido |

Contas feitas pelo sistema: falta pagar = valor total − soma dos pagamentos; total de materiais = soma dos materiais do pedido; lucro = valor total − total de materiais. Os pagamentos têm data própria para o faturamento do período contar o dinheiro no dia em que entrou.

## Parte técnica

O sistema é um programa de Windows feito com Tauri, com os dados e o login no Supabase. Tudo no plano grátis.

| Parte | Ferramenta | Custo |
| --- | --- | --- |
| Programa (telas) | Tauri + HTML/CSS/JavaScript | Grátis |
| Banco de dados e login | Supabase, plano Free | Grátis |
| Instalador para o PC dela | Gerado pelo Tauri (.exe ou .msi) | Grátis |
| Atualização automática | Tauri Updater + GitHub Releases | Grátis |
| Código-fonte | GitHub | Grátis |

**Por que os dados ficam na nuvem:** o computador da minha mãe desliga sozinho por problema na fonte. Com os dados no Supabase, cada alteração é salva na hora e nada se perde, mesmo se o PC desligar ou parar de funcionar. O programa precisa de internet para funcionar.

**Segurança:** cada tabela no Supabase fica protegida por regras de acesso (RLS), para só a conta logada ver e alterar os próprios dados. A revisão de segurança entra no final do desenvolvimento.

**Onde cada coisa é instalada**

- **No meu computador** (onde o programa é desenvolvido): Node.js, Rust, as ferramentas de compilação C++ do Visual Studio e o Tauri. Tudo grátis.
- **No computador da minha mãe:** só o instalador final do programa. O Windows mostra o aviso de "aplicativo desconhecido" na primeira instalação, e basta clicar em "Executar mesmo assim".

**Atualizações:** quando eu lançar uma versão nova no GitHub, o programa dela **avisa** (uma faixa no pé da janela, com o botão "Atualizar agora") e, **na primeira vez do dia em que ela abrir o programa**, **se atualiza sozinho** e mostra um aviso na tela (a atualização sozinha vale a partir da versão 0.2.3).

## Perguntas em aberto

- [ ] O formulário de Novo Pedido cobre o que ela precisa, ou falta algum campo?
- [x] Quais medidas da criança ela usa? Respondido em 08/12/2026 com as fichas de papel dela (rosa e azul): ver a seção 4.
- [ ] Um pedido pode ter mais de uma criança (ex.: vestidos iguais para irmãs)?
- [ ] Além dela, quem mais precisa de acesso? Cada pessoa precisa de uma conta criada no Supabase.
- [x] Uso só no computador (confirmado): o layout é pensado para tela de PC.
- [ ] Precisa guardar endereço, ou as entregas são sempre combinadas pelo WhatsApp?
