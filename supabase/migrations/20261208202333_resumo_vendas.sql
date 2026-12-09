-- =============================================================================
-- Ateliê Ternura Kids | Etapa 9 | Tela Vendas: resumo de um período numa única chamada
-- =============================================================================
-- O programa chama esta função (supabase.rpc) quando abre a tela Vendas ou troca o período.
-- Ela devolve os 4 indicadores e o histórico de vendas já calculados pelo banco, assim a tela
-- não precisa baixar todos os pedidos e fazer as contas sozinha.
--
-- Regras (são as mesmas que a tela explica para a usuária):
--  * Venda CANCELADA não entra no faturamento, no lucro, na quantidade de vendas nem no "a receber".
--    Ela só aparece no histórico, marcada como cancelada.
--  * FATURAMENTO = tudo que foi RECEBIDO no período (entradas e quitações), pela data do pagamento
--    (não pela data do pedido).
--  * LUCRO e QUANTIDADE DE VENDAS contam os pedidos FEITOS no período (pela data em que o pedido foi
--    criado): valor total menos o custo dos materiais do pedido.
--  * A RECEBER = o que ainda falta receber de todos os pedidos ativos, de qualquer data. Não depende do
--    período: é a "foto" de hoje do que os clientes ainda devem.
--  * HISTÓRICO = os pedidos feitos no período (ativos e cancelados), do mais novo para o mais antigo,
--    com quanto já foi pago de cada um.
--  * As datas são comparadas no horário de Brasília (o mesmo fuso de pagamentos.data). O Brasil não
--    tem horário de verão, então não há dia "perdido" ou repetido.
--
-- Segurança (mesmo padrão de criar_pedido e salvar_materiais):
--  * "security invoker": roda com os direitos de QUEM CHAMOU, então a RLS continua valendo e cada
--    conta só enxerga os próprios pedidos, pagamentos e materiais.
--  * "set search_path = ''": só enxerga o que está escrito com o schema (public.pedidos...).
--  * Só quem fez login pode chamar: o execute é tirado de public/anon e dado só a authenticated.
create function public.resumo_vendas(p_de date, p_ate date)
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

-- Permissões: o Supabase entrega todo execute novo a anon e authenticated. Tiramos de todos e devolvemos
-- só a authenticated (quem fez login).
revoke all on function public.resumo_vendas(date, date) from public, anon, authenticated;
grant execute on function public.resumo_vendas(date, date) to authenticated;
