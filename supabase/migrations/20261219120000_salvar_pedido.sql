-- Editar pedido (pedido do Johan, 19/12/2026): corrige o produto, a quantidade, o valor total, a forma de pagamento,
-- o prazo e a lista de pagamentos de um pedido que já existe. Quem é o pedido (cliente e criança) não muda.
--
-- Como salvar_materiais, troca a lista de pagamentos inteira pela nova e é tudo ou nada: se algo estiver errado, nada muda.
-- É `security invoker`: roda com as permissões de quem chama, então a RLS continua valendo (pedido de outra conta
-- "não existe" aqui). Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.
--
-- p_pagamentos: [{ "valor": 190.25, "data": "2026-12-10", "tipo": "entrada" }, ...]  (lista vazia = nenhum pagamento)
create function public.salvar_pedido(
  p_pedido_id uuid,
  p_produto text,
  p_quantidade integer,
  p_valor_total numeric,
  p_forma_pagamento text,
  p_prazo_entrega date,
  p_pagamentos jsonb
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

  select coalesce(sum((x ->> 'valor')::numeric), 0) into v_soma from jsonb_array_elements(p_pagamentos) as x;
  if v_soma > p_valor_total then
    raise exception 'O total pago não pode ser maior que o valor total.' using errcode = '23514';
  end if;
  if exists (select 1 from jsonb_array_elements(p_pagamentos) as x where (x ->> 'data')::date > v_hoje) then
    raise exception 'A data de um pagamento não pode ser no futuro.' using errcode = '23514';
  end if;

  -- As regras de cada coluna (produto 1 a 200 letras, quantidade > 0, valor >= 0, forma pix/cartao/dinheiro, valor do
  -- pagamento > 0, tipo entrada/quitacao) são as das próprias tabelas: um valor ruim derruba tudo.
  update public.pedidos
     set produto = p_produto, quantidade = p_quantidade, valor_total = p_valor_total,
         forma_pagamento = p_forma_pagamento, prazo_entrega = p_prazo_entrega
   where id = p_pedido_id;

  delete from public.pagamentos where pedido_id = p_pedido_id;

  insert into public.pagamentos (pedido_id, valor, data, tipo)
  select p_pedido_id, (x ->> 'valor')::numeric, (x ->> 'data')::date, x ->> 'tipo'
  from jsonb_array_elements(p_pagamentos) as x;
end;
$$;

-- Permissões: o Supabase entrega todo execute novo a anon e authenticated. Tiramos de todos e devolvemos só a authenticated.
revoke all on function public.salvar_pedido(uuid, text, integer, numeric, text, date, jsonb) from public, anon, authenticated;
grant execute on function public.salvar_pedido(uuid, text, integer, numeric, text, date, jsonb) to authenticated;
