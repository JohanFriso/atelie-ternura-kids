-- Registrar uma venda antiga (pedido do Johan, 19/12/2026): uma venda que a Joice nunca lançou no sistema.
--
-- A função cria, de uma vez só (tudo ou nada): o pedido já ENTREGUE, os pagamentos (cada um com a data em que o dinheiro entrou) e os
-- materiais (opcionais). A venda conta no mês em que foi feita: Vendas olha o dia de `criado_em` (no horário de Brasília) e o dia de cada
-- pagamento. Por isso `criado_em` vira o meio-dia da data da venda em Brasília (meio-dia, para o dia não escorregar com o fuso).
-- Pedido todo pago já nasce arquivado (não aparece no quadro de Produção, mas continua em Vendas e no histórico da cliente); pedido que
-- ainda tem saldo fica na coluna Entregue, com o "Marcar como quitado".
--
-- Como criar_pedido, é `security invoker` (a RLS vale: não dá para ligar a venda à cliente ou à criança de outra conta) e só a conta logada
-- executa. p_id vem do programa: se a resposta da internet se perder e ela tentar de novo, o banco recusa a duplicata (23505).
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.
--
-- p_pagamentos: [{ "valor": 400, "data": "2026-05-10", "tipo": "entrada" }, ...]   p_materiais: [{ "nome": "Tule", "valor": 48.5 }, ...]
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
  p_materiais jsonb default '[]'::jsonb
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
                              prazo_entrega, etapa, entregue_em, criado_em, arquivado_em)
  values (p_id, p_mae_id, p_crianca_id, p_produto, p_quantidade, p_valor_total, p_forma_pagamento,
          p_data_venda, 'entregue', p_data_venda, (p_data_venda + time '12:00') at time zone 'America/Sao_Paulo',
          case when v_soma >= p_valor_total then v_hoje end);

  insert into public.pagamentos (pedido_id, valor, data, tipo)
  select p_id, (x ->> 'valor')::numeric, (x ->> 'data')::date, x ->> 'tipo'
  from jsonb_array_elements(p_pagamentos) as x;

  insert into public.materiais_pedido (pedido_id, nome, valor, produto)
  select p_id, m ->> 'nome', (m ->> 'valor')::numeric, nullif(trim(m ->> 'produto'), '')
  from jsonb_array_elements(coalesce(p_materiais, '[]'::jsonb)) as m;

  return p_id;
end;
$$;

revoke all on function public.criar_venda_antiga(uuid, uuid, uuid, text, integer, numeric, text, date, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.criar_venda_antiga(uuid, uuid, uuid, text, integer, numeric, text, date, jsonb, jsonb) to authenticated;
