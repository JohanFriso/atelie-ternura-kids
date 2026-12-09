-- =============================================================================
-- Ateliê Ternura Kids | Etapa 9 (ajuste) | Pedidos: "Arquivar" (tirar do quadro um pedido entregue e pago)
-- =============================================================================
-- ARQUIVADO EM: o dia em que o pedido foi arquivado, pelo botão "Arquivar" da coluna Entregue. Arquivar NÃO apaga nem
-- cancela nada: o pedido continua ativo, com os pagamentos e os materiais, e segue aparecendo na tela Vendas (e em todos os
-- números dela) e no histórico da cliente. Só deixa de aparecer no quadro de Produção, para a coluna Entregue não ficar
-- acumulando pedidos antigos. Vazio (null) = o pedido continua no quadro.
--
-- A regra abaixo garante que só um pedido ENTREGUE pode estar arquivado, mesmo que algum dia o programa erre
-- (é a mesma ideia da data de entrega, na migração 20261208161114).
-- Nada mais muda: as regras de acesso (RLS) e as permissões da tabela valem para a coluna nova, e o campo status
-- continua dizendo se a venda está ativa ou cancelada (as contas da tela Vendas não mudam).
alter table public.pedidos add column arquivado_em date;
alter table public.pedidos
  add constraint pedidos_arquivado_em_confere check (arquivado_em is null or etapa = 'entregue');
