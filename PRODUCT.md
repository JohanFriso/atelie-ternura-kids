# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Programa de Windows feito com Tauri v2: as telas são HTML/CSS/JavaScript puro, sem bundler, rodando no WebView2, o motor do Chromium. Não há versão para celular.)

## Users

- **Usuária principal:** a dona do Ateliê Ternura Kids, que costura vestidos infantis sob encomenda. Não é da área de tecnologia. Usa o programa sozinha, num notebook simples com Windows 10 64 bits, durante o dia de trabalho no ateliê: anota pedidos, acompanha a costura, confere quem já pagou e consulta medidas.
- **Quem cuida do programa:** o filho dela, o Johan. Cria a conta no Supabase, publica as versões novas, restaura cópias de segurança e troca a senha quando ela esquece. Ele também usa o programa no PC dele para testar.

## Product Purpose

Substituir os cadernos e as fichas de papel do ateliê por um programa só: clientes (mães, crianças e as próprias clientes adultas) com as fichas de medidas, os pedidos passando por um quadro de produção até a entrega, os pagamentos e o que falta receber, os materiais gastos em cada pedido, e o faturamento e o lucro do período. Sucesso é ela abrir o programa todo dia sem ajuda e não perder nenhum pedido, prazo ou pagamento.

## Positioning

Feito para um ateliê só, do jeito que ele trabalha: as fichas de medidas têm os mesmos nomes e blocos das folhas de papel dela (rosa para menina, azul para menino), os pedidos seguem as quatro etapas do ateliê (Aprovados, Em Produção, Finalizado, Entregue) e o recibo sai com a logo e o nome do ateliê. Inspirado no Gestão Arteira Pro, mas bem mais enxuto. Gratuito e de uso pessoal: não é vendido a ninguém.

## Operating Context

- Uso diário no notebook do ateliê, com a janela maximizada; o programa abre com no mínimo 960 × 600 px. O PC dela desliga sozinho às vezes (problema na fonte), por isso tudo é salvo na nuvem na hora.
- Precisa de internet: os dados e o login ficam no Supabase (plano grátis).
- Imprime recibos, fichas de pedido e o relatório de vendas (A4, sempre no tema claro, sem depender de cor de fundo).
- Conversa com as clientes pelo WhatsApp; o programa abre a conversa.
- Atualiza sozinho pelo GitHub Releases (na primeira abertura do dia) e faz uma cópia de segurança diária no próprio PC.

## Capabilities and Constraints

- **Telas:** Entrada (login), Vendas (período, 5 indicadores, histórico com ordenar e filtrar, recibo, cancelar venda, relatório), Produção (quadro de 4 colunas, cartões com mover, arrastar, minimizar, quitar, materiais, medidas, WhatsApp, imprimir, arquivar e excluir; formulário Novo pedido), Clientes (lista com busca, ficha da cliente, crianças, fichas de medidas, histórico de pedidos) e Minha conta (e-mail e Sair, identidade do ateliê com logo ajustável, cópia de segurança).
- **Regras de negócio** (não mudam por causa do visual): falta pagar = valor total − pagamentos; lucro = vendas − materiais; faturamento conta o dinheiro no dia em que entrou; venda cancelada continua no histórico; estado nunca só com cor ("Atrasado", "Pago" sempre escritos).
- **Técnica:** sem bundler e sem framework; sem bibliotecas de animação (transições CSS e Web Animations API); fontes e ícones embutidos no projeto, nada baixado da internet; a política de segurança (CSP) do Tauri bloqueia recursos de fora.
- **Repositório público no GitHub:** nada de dados reais de clientes, e-mails ou números reais em arquivos que vão para o repositório. Fontes e imagens só com licença que permita redistribuir.
- **PC simples:** desempenho vem antes de efeito; blur e sombras grandes com moderação.

## Brand Commitments

- Nome: **Ateliê Ternura Kids**. Logo da dona: a menina com a agulha e o carretel e as letras "Ateliê Ternura Kids" (arquivo em `src/img/logo-atelie.png`; original em `design/logo-original.png`). Usar sempre inteira, sem cortar, esticar ou trocar cores.
- Paleta da identidade (imagem enviada pelo Johan em 10/12/2026): rosa `#F49DC0`, menta `#95F4DB`, pistache `#BBE073`, amarelo manteiga `#FFF7C4`, marrom `#885F32`, e uma lavanda escolhida para combinar (a imagem repete o código do rosa no círculo lilás). Tons pastel nunca são cor de texto.
- Tipografia da identidade: Rencana (títulos) e Intro Script Light (enfeites). **Decisão do Johan em 10/12/2026:** no programa entram fontes parecidas de licença aberta (OFL), com acentos do português, porque a Rencana grátis parece não ter acentos e a Intro Script é paga e exige licença de embutir; o repositório é público.
- Voz: português simples, frases curtas, sem termo técnico; botões com verbo e palavra (não só ícone).
- Sensação desejada (pedido do Johan em 10/12/2026): delicada, acolhedora, criativa, organizada, profissional, com personalidade; infantil sofisticado, sem parecer infantilizado e sem parecer painel administrativo genérico.

## Evidence on Hand

- Capturas da versão 0.2.3 (login, Vendas, Produção, Clientes, Minha conta) e a imagem da paleta, enviadas no chat em 10/12/2026. As capturas têm dados reais de clientes e **não** vão para o repositório.
- Os textos, regras e telas existentes no código (`src/`) e no README.
- Não há depoimentos, números de uso nem material de divulgação: o programa não é vendido.

## Product Principles

1. **Ela tem que conseguir sozinha.** Clareza vence efeito; cada estado diz em palavras o que aconteceu e o que fazer.
2. **Nada se perde.** Salvar é imediato e visível; apagar sempre pede confirmação e diz o que vai embora.
3. **O ateliê aparece nos detalhes.** A marca vive na costura, nas cores das etapas e nas letras, sem atrapalhar tabela, formulário ou valor.
4. **Leve no PC simples.** Nenhum efeito pode deixar o programa lento ou piscar.
5. **O visual não muda regra.** Redesenhar nunca remove, quebra ou altera uma função.

## Accessibility & Inclusion

- Todo texto com contraste de 4,5:1 ou mais nos dois temas (claro e escuro); bordas de campo e anel de foco com 3:1 ou mais.
- Uso pelo teclado em tudo (foco visível, Esc fecha janelas, Enter nas medidas passa para a próxima).
- Letras grandes (texto base 17 px, mínimo 14 px) e alvos de clique de 44 px ou mais.
- **Movimento: o programa SEMPRE anima**, mesmo com os "Efeitos de animação" do Windows desligados (decisão do Johan em 08/12/2026, confirmada em 10/12/2026). Por isso as animações têm de ser curtas, interrompíveis e sem nada contínuo, piscando ou girando sem parar.
