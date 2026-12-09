-- =============================================================================
-- Ateliê Ternura Kids | Etapa 7 | Pedidos: data de entrega e funções que gravam várias linhas de uma vez
-- =============================================================================

-- 1) ENTREGUE EM: o dia em que o pedido foi entregue. Aparece no cartão ("Entregue 03/12") e decide quais
--    pedidos entregues o quadro de produção mostra (os mais recentes). A data só existe enquanto o pedido
--    está na etapa "entregue": ao voltar para "finalizado", o programa apaga a data. A regra abaixo
--    garante isso mesmo que algum dia o programa erre.
alter table public.pedidos add column entregue_em date;
alter table public.pedidos
  add constraint pedidos_entregue_em_confere check ((etapa = 'entregue') = (entregue_em is not null));


-- 2) FUNÇÕES. O programa chama estas duas (supabase.rpc) quando precisa gravar VÁRIAS linhas de uma vez.
--    O banco faz tudo dentro de uma transação: ou grava tudo, ou não grava nada. Assim, mesmo que o PC
--    desligue ou a internet caia no meio, não sobra pedido pela metade (sem a entrada, sem os materiais).
--
--    Segurança:
--     * "security invoker": a função roda com os direitos de QUEM CHAMOU, então as regras de acesso (RLS)
--       valem como se o programa tivesse gravado linha por linha: cada conta só mexe no que é dela e não
--       dá para ligar um pedido à mãe ou à criança de outra conta.
--     * "set search_path = ''": a função só enxerga o que está escrito com o schema (public.pedidos...);
--       ninguém consegue trocar uma tabela por outra de mesmo nome em outro schema.
--     * Só quem fez login pode chamar: o execute é tirado de public/anon e dado só a authenticated.


-- 2a) Cria o pedido completo: o pedido, o pagamento de entrada (se houver) e os materiais.
--     p_id é gerado pelo programa. Se a resposta da internet se perder e ela tentar de novo, o segundo
--     envio bate na chave repetida (erro 23505) em vez de criar um pedido duplicado.
--     p_materiais é uma lista em JSON: [{"nome": "Tule", "valor": 48.5}, ...]
create function public.criar_pedido(
  p_id uuid,
  p_mae_id uuid,
  p_crianca_id uuid,
  p_produto text,
  p_quantidade integer,
  p_valor_total numeric,
  p_forma_pagamento text,
  p_prazo_entrega date,
  p_entrada numeric,
  p_materiais jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_entrada is null or p_entrada < 0 or p_entrada > p_valor_total then
    raise exception 'A entrada não pode ser negativa nem maior que o valor total.' using errcode = '23514';
  end if;

  insert into public.pedidos (id, mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega)
  values (p_id, p_mae_id, p_crianca_id, p_produto, p_quantidade, p_valor_total, p_forma_pagamento, p_prazo_entrega);

  if p_entrada > 0 then
    insert into public.pagamentos (pedido_id, valor, tipo) values (p_id, p_entrada, 'entrada');
  end if;

  insert into public.materiais_pedido (pedido_id, nome, valor)
  select p_id, m ->> 'nome', (m ->> 'valor')::numeric
  from jsonb_array_elements(coalesce(p_materiais, '[]'::jsonb)) as m;

  return p_id;
end;
$$;


-- 2b) Troca a lista de materiais de um pedido pela lista nova (apaga os antigos e grava os novos, tudo
--     ou nada). Lista vazia = o pedido fica sem materiais.
create function public.salvar_materiais(p_pedido_id uuid, p_materiais jsonb)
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

  insert into public.materiais_pedido (pedido_id, nome, valor)
  select p_pedido_id, m ->> 'nome', (m ->> 'valor')::numeric
  from jsonb_array_elements(coalesce(p_materiais, '[]'::jsonb)) as m;
end;
$$;


-- 2c) Permissões: o Supabase entrega todo execute novo a anon e authenticated. Tiramos de todos e devolvemos
--     só a authenticated (quem fez login).
revoke all on function public.criar_pedido(uuid, uuid, uuid, text, integer, numeric, text, date, numeric, jsonb)
  from public, anon, authenticated;
grant execute on function public.criar_pedido(uuid, uuid, uuid, text, integer, numeric, text, date, numeric, jsonb)
  to authenticated;

revoke all on function public.salvar_materiais(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.salvar_materiais(uuid, jsonb) to authenticated;
