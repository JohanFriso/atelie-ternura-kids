# Editar pedido (pedido do Johan, 19/12/2026)

**Pedido:** poder editar um pedido que já existe (como já se faz com os materiais), corrigindo dado digitado errado. Aprovado pelo Johan: "pode começar".

## O que muda
- Botão **Editar pedido** no cartão da Produção (colunas Aprovados a Entregue; pedido arquivado ou cancelado não aparece/não edita).
- Janela com: Produto (texto livre), Quantidade, Valor total, Forma de pagamento (Pix/Dinheiro; um pedido antigo com Cartão continua mostrando Cartão), Prazo de entrega e **Pagamentos** (lista de linhas valor + data, como a lista de materiais), com o total pago e o quanto falta.
- Quem é o pedido (cliente/criança) **não** muda: errou a pessoa, cancela e refaz.
- Não há linhas de "itens" dentro do pedido: o produto continua um texto só (ex.: "vestido, laço e guardanapos") e o valor total é o que ela digita.

## Regras
- Produto: 1 a 200 letras. Quantidade: 1 a 999. Valor total: maior que zero. Prazo: data válida.
- Pagamento: valor maior que zero e data que não seja futura; linha totalmente em branco é ignorada.
- O total pago não pode passar do valor total (a janela diz quanto já foi pago).
- Um pagamento que já existia mantém o tipo (entrada/quitação); o novo é "entrada" se o pedido não tinha nenhum pagamento, senão "quitação".

## Banco
Função nova `salvar_pedido(p_pedido_id, p_produto, p_quantidade, p_valor_total, p_forma_pagamento, p_prazo_entrega, p_pagamentos jsonb)`, `security invoker` (a RLS vale), só `authenticated`. Atualiza o pedido e troca a lista de pagamentos inteira, tudo ou nada. Recusa pedido que não é da conta (P0002), cancelado ou arquivado, pagamento com data futura e total pago maior que o valor total. Migração `supabase/migrations/20261219120000_salvar_pedido.sql`, aplicada à mão no SQL Editor pelo Johan.

## Não faz
Trocar a pessoa do pedido, mexer na etapa (isso é o Avançar/Voltar), mexer nos materiais (já têm a janela deles), editar pedido arquivado.
