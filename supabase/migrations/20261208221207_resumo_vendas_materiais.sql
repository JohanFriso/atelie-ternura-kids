-- =============================================================================
-- Ateliê Ternura Kids | Etapa 9 | Tela Vendas: novo indicador "Materiais" (quanto foi gasto com materiais)
-- =============================================================================
-- É a mesma função resumo_vendas da migração anterior (20261208202333_resumo_vendas.sql), com UMA chave a mais
-- no resultado:
--   'materiais' = a soma dos materiais dos pedidos ATIVOS feitos no período. É a parte "menos os materiais" do
--   lucro mostrada sozinha (lucro = valor total dos pedidos - materiais). Segue as mesmas regras do lucro:
--   pedido cancelado fica de fora (o material dele também) e vale o dia em que o pedido foi feito, no horário
--   de Brasília.
-- O resto (as outras regras e a segurança) continua como na migração anterior: veja o cabeçalho dela.
-- O "create or replace" troca só o corpo da função; as permissões são ditas de novo no fim para esta migração
-- valer sozinha.
create or replace function public.resumo_vendas(p_de date, p_ate date)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  -- Pedidos feitos no período, já com o dia (horário de Brasília) em que foram feitos.
  with feitos as (
    select ped.id, ped.mae_id, ped.crianca_id, ped.produto, ped.quantidade,
           ped.forma_pagamento, ped.valor_total, ped.status, ped.criado_em,
           (ped.criado_em at time zone 'America/Sao_Paulo')::date as dia
    from public.pedidos ped
    where (ped.criado_em at time zone 'America/Sao_Paulo')::date between p_de and p_ate
  )
  select jsonb_build_object(
    -- dinheiro que entrou no período (só de vendas ativas)
    'faturamento', coalesce((
      select sum(pag.valor)
      from public.pagamentos pag
      join public.pedidos ped on ped.id = pag.pedido_id
      where ped.status = 'ativo' and pag.data between p_de and p_ate
    ), 0),
    -- valor total menos materiais, dos pedidos ativos feitos no período
    'lucro', coalesce((
      select sum(fei.valor_total - coalesce((
        select sum(mat.valor) from public.materiais_pedido mat where mat.pedido_id = fei.id
      ), 0))
      from feitos fei
      where fei.status = 'ativo'
    ), 0),
    -- quanto foi gasto com materiais nos pedidos ativos feitos no período
    'materiais', coalesce((
      select sum(mat.valor)
      from public.materiais_pedido mat
      join feitos fei on fei.id = mat.pedido_id
      where fei.status = 'ativo'
    ), 0),
    -- quantidade de pedidos ativos feitos no período
    'vendas', (select count(*) from feitos fei where fei.status = 'ativo'),
    -- o que falta receber dos pedidos ativos (qualquer data); nunca negativo por pedido
    'a_receber', coalesce((
      select sum(greatest(ped.valor_total - coalesce((
        select sum(pag.valor) from public.pagamentos pag where pag.pedido_id = ped.id
      ), 0), 0))
      from public.pedidos ped
      where ped.status = 'ativo'
    ), 0),
    -- uma linha por pedido do período (ativo ou cancelado)
    'historico', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', fei.id,
          'dia', fei.dia,
          'mae', mae.nome,
          'crianca', cri.nome,
          'produto', fei.produto,
          'quantidade', fei.quantidade,
          'forma_pagamento', fei.forma_pagamento,
          'valor_total', fei.valor_total,
          'status', fei.status,
          'pago', coalesce((select sum(pag.valor) from public.pagamentos pag where pag.pedido_id = fei.id), 0)
        ) order by fei.criado_em desc)
      from feitos fei
      left join public.maes mae on mae.id = fei.mae_id
      left join public.criancas cri on cri.id = fei.crianca_id
    ), '[]'::jsonb)
  );
$$;

-- Permissões: tiramos de todos e devolvemos só a authenticated (quem fez login), como na migração anterior.
revoke all on function public.resumo_vendas(date, date) from public, anon, authenticated;
grant execute on function public.resumo_vendas(date, date) to authenticated;
