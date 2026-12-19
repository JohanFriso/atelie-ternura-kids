-- =============================================================================
-- Ateliê Ternura Kids | Nome de quem não está cadastrada, na venda sem cliente (pedido do Johan, 19/12/2026)
-- =============================================================================
-- Na venda antiga sem cliente cadastrada (migração anterior, 20261219210000), o histórico só diria "Cliente sem cadastro": o Johan
-- não saberia quem comprou. Agora dá para escrever o NOME da pessoa (opcional).
--
-- O que muda (três coisas):
--  1) Coluna nova pedidos.cliente_avulsa (texto, de 1 a 120 letras sem os espaços das pontas, ou vazio). Um `check` só deixa o nome
--     existir quando mae_id é vazio: quem tem cliente cadastrada usa o nome dela, em maes.
--  2) criar_venda_antiga ganha o parâmetro p_cliente_avulsa (o último, com padrão null). Mudar a lista de parâmetros cria OUTRA função
--     em vez de trocar a antiga (e as duas juntas confundiriam a chamada), por isso a antiga é apagada antes. O resto da função é igual;
--     as permissões são ditas de novo no fim.
--  3) resumo_vendas devolve, em cada linha do histórico, a chave "cliente_avulsa" (o nome, ou null). É a mesma função da migração
--     20261208221207, só com essa chave a mais; "mae" continua sendo só a cliente cadastrada.
--
-- O que NÃO muda: salvar_pedido, excluir_mae_com_pedidos e exportar_dados (esta devolve todas as colunas, inclusive a nova).
-- Compatibilidade: as versões antigas do programa ignoram a chave nova e mostram "Sem nome"/"Cliente sem cadastro", sem quebrar.
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.

alter table public.pedidos
  add column cliente_avulsa text
    check (cliente_avulsa is null or char_length(trim(cliente_avulsa)) between 1 and 120);

alter table public.pedidos
  add constraint pedidos_nome_avulso_sem_cliente check (cliente_avulsa is null or mae_id is null);

comment on column public.pedidos.cliente_avulsa is
  'O nome de quem comprou e não está cadastrada (venda sem cliente, de "Registrar venda antiga"). Só existe quando mae_id é vazio.';

drop function public.criar_venda_antiga(uuid, uuid, uuid, text, integer, numeric, text, date, jsonb, jsonb);

create function public.criar_venda_antiga(
  p_id uuid,
  p_mae_id uuid,
  p_crianca_id uuid,
  p_produto text,
  p_quantidade integer,
  p_valor_total numeric,
  p_forma_pagamento text,
  p_data_venda date,
  p_pagamentos jsonb,
  p_materiais jsonb default '[]'::jsonb,
  p_cliente_avulsa text default null
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_soma numeric;
begin
  if p_data_venda is null or p_data_venda > v_hoje then
    raise exception 'A data da venda não pode ser vazia nem no futuro.' using errcode = '23514';
  end if;
  if p_pagamentos is null or jsonb_typeof(p_pagamentos) <> 'array' then
    raise exception 'A lista de pagamentos precisa ser uma lista.' using errcode = '23514';
  end if;
  if p_materiais is not null and jsonb_typeof(p_materiais) <> 'array' then
    raise exception 'A lista de materiais precisa ser uma lista.' using errcode = '23514';
  end if;

  select coalesce(sum((x ->> 'valor')::numeric), 0) into v_soma from jsonb_array_elements(p_pagamentos) as x;
  if v_soma > p_valor_total then
    raise exception 'O total pago não pode ser maior que o valor total.' using errcode = '23514';
  end if;
  if exists (select 1 from jsonb_array_elements(p_pagamentos) as x where (x ->> 'data')::date > v_hoje) then
    raise exception 'A data de um pagamento não pode ser no futuro.' using errcode = '23514';
  end if;

  insert into public.pedidos (id, mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento,
                              prazo_entrega, etapa, entregue_em, criado_em, arquivado_em, cliente_avulsa)
  values (p_id, p_mae_id, p_crianca_id, p_produto, p_quantidade, p_valor_total, p_forma_pagamento,
          p_data_venda, 'entregue', p_data_venda, (p_data_venda + time '12:00') at time zone 'America/Sao_Paulo',
          case when v_soma >= p_valor_total then v_hoje end, nullif(trim(p_cliente_avulsa), ''));

  insert into public.pagamentos (pedido_id, valor, data, tipo)
  select p_id, (x ->> 'valor')::numeric, (x ->> 'data')::date, x ->> 'tipo'
  from jsonb_array_elements(p_pagamentos) as x;

  insert into public.materiais_pedido (pedido_id, nome, valor, produto)
  select p_id, m ->> 'nome', (m ->> 'valor')::numeric, nullif(trim(m ->> 'produto'), '')
  from jsonb_array_elements(coalesce(p_materiais, '[]'::jsonb)) as m;

  return p_id;
end;
$$;

revoke all on function public.criar_venda_antiga(uuid, uuid, uuid, text, integer, numeric, text, date, jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.criar_venda_antiga(uuid, uuid, uuid, text, integer, numeric, text, date, jsonb, jsonb, text) to authenticated;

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
           ped.forma_pagamento, ped.valor_total, ped.status, ped.criado_em, ped.cliente_avulsa,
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
          'cliente_avulsa', fei.cliente_avulsa,   -- o nome digitado de quem não está cadastrada (mae vem vazio)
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

revoke all on function public.resumo_vendas(date, date) from public, anon, authenticated;
grant execute on function public.resumo_vendas(date, date) to authenticated;
