-- Materiais separados por produto (pedido do Johan, 19/12/2026).
-- Um pedido pode ter mais de um produto ("toucas cirúrgicas, laço"); cada material pode dizer a qual deles pertence.
--
-- 1) Coluna nova e opcional `produto` em materiais_pedido (nulo = sem produto definido, como todos os materiais de antes).
-- 2) salvar_materiais passa a guardar o `produto` de cada item (se vier).
-- 3) salvar_pedido ganha um último parâmetro opcional, p_materiais: se vier, troca a lista de materiais do pedido na mesma gravação
--    (tudo ou nada, junto com o pedido e os pagamentos); se não vier, os materiais ficam como estão.
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.

alter table public.materiais_pedido
  add column produto text check (produto is null or char_length(trim(produto)) between 1 and 200);


-- 2) salvar_materiais: igual à de antes, agora com o produto de cada material. Texto em branco vira "sem produto".
create or replace function public.salvar_materiais(p_pedido_id uuid, p_materiais jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- A RLS esconde os pedidos de outras contas: se o pedido não aparece aqui, ele não existe para quem chamou.
  perform 1 from public.pedidos where id = p_pedido_id;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  end if;

  delete from public.materiais_pedido where pedido_id = p_pedido_id;

  insert into public.materiais_pedido (pedido_id, nome, valor, produto)
  select p_pedido_id, m ->> 'nome', (m ->> 'valor')::numeric, nullif(trim(m ->> 'produto'), '')
  from jsonb_array_elements(coalesce(p_materiais, '[]'::jsonb)) as m;
end;
$$;


-- 3) salvar_pedido: a versão de antes (7 parâmetros) sai e entra a nova (8, o último é opcional).
drop function public.salvar_pedido(uuid, text, integer, numeric, text, date, jsonb);

create function public.salvar_pedido(
  p_pedido_id uuid,
  p_produto text,
  p_quantidade integer,
  p_valor_total numeric,
  p_forma_pagamento text,
  p_prazo_entrega date,
  p_pagamentos jsonb,
  p_materiais jsonb default null
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status text;
  v_arquivado date;
  v_soma numeric;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_troca_materiais boolean := p_materiais is not null and jsonb_typeof(p_materiais) <> 'null';
begin
  -- A RLS esconde os pedidos de outras contas: se o pedido não aparece aqui, ele não existe para quem chamou.
  select status, arquivado_em into v_status, v_arquivado from public.pedidos where id = p_pedido_id for update;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  end if;
  if v_status <> 'ativo' or v_arquivado is not null then
    raise exception 'Um pedido cancelado ou arquivado não pode ser editado.' using errcode = '23514';
  end if;

  if p_pagamentos is null or jsonb_typeof(p_pagamentos) <> 'array' then
    raise exception 'A lista de pagamentos precisa ser uma lista.' using errcode = '23514';
  end if;
  if v_troca_materiais and jsonb_typeof(p_materiais) <> 'array' then
    raise exception 'A lista de materiais precisa ser uma lista.' using errcode = '23514';
  end if;

  select coalesce(sum((x ->> 'valor')::numeric), 0) into v_soma from jsonb_array_elements(p_pagamentos) as x;
  if v_soma > p_valor_total then
    raise exception 'O total pago não pode ser maior que o valor total.' using errcode = '23514';
  end if;
  if exists (select 1 from jsonb_array_elements(p_pagamentos) as x where (x ->> 'data')::date > v_hoje) then
    raise exception 'A data de um pagamento não pode ser no futuro.' using errcode = '23514';
  end if;

  -- As regras de cada coluna (produto 1 a 200 letras, quantidade > 0, valor >= 0, forma pix/cartao/dinheiro, valor do
  -- pagamento > 0, tipo entrada/quitacao, material com nome e valor) são as das próprias tabelas: um valor ruim derruba tudo.
  update public.pedidos
     set produto = p_produto, quantidade = p_quantidade, valor_total = p_valor_total,
         forma_pagamento = p_forma_pagamento, prazo_entrega = p_prazo_entrega
   where id = p_pedido_id;

  delete from public.pagamentos where pedido_id = p_pedido_id;

  insert into public.pagamentos (pedido_id, valor, data, tipo)
  select p_pedido_id, (x ->> 'valor')::numeric, (x ->> 'data')::date, x ->> 'tipo'
  from jsonb_array_elements(p_pagamentos) as x;

  if v_troca_materiais then
    delete from public.materiais_pedido where pedido_id = p_pedido_id;

    insert into public.materiais_pedido (pedido_id, nome, valor, produto)
    select p_pedido_id, m ->> 'nome', (m ->> 'valor')::numeric, nullif(trim(m ->> 'produto'), '')
    from jsonb_array_elements(p_materiais) as m;
  end if;
end;
$$;

-- Permissões: o Supabase entrega todo execute novo a anon e authenticated. Tiramos de todos e devolvemos só a authenticated.
revoke all on function public.salvar_pedido(uuid, text, integer, numeric, text, date, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.salvar_pedido(uuid, text, integer, numeric, text, date, jsonb, jsonb) to authenticated;
