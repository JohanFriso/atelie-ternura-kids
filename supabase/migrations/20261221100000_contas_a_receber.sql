-- =============================================================================
-- Ateliê Ternura Kids | Etapa 3C (Financeiro) | Contas a receber: a função contas_a_receber
-- =============================================================================
-- Alimenta as partes "Contas a receber" e "Previsão de entradas" da tela Financeiro. Devolve UMA lista, em JSON, com um objeto por pedido que ainda
-- tem saldo a receber (todos os meses, sem filtro de data):
--   { "id", "dia", "produto", "quantidade", "valor_total", "pago", "falta", "prazo_entrega", "entregue_em",
--     "mae", "telefone", "crianca", "cliente_avulsa" }
-- Quem entra: pedidos ATIVOS (venda cancelada fica de fora) cujo valor total é maior do que o que já foi pago (soma de todos os pagamentos dele).
-- "falta" = valor total − pago. Por isso a soma de "falta" é exatamente o "A receber" da tela Vendas (função resumo_vendas, que soma o mesmo saldo
-- por pedido, sem deixar saldo negativo). "dia" é o dia em que o pedido foi feito, no horário de Brasília. Pedido de cliente sem cadastro traz
-- "mae" e "telefone" vazios e o nome digitado em "cliente_avulsa"; pedido da própria cliente traz "crianca" vazia.
-- A lista sai em ordem de data prevista (a da entrega, se já entregue, ou o prazo combinado), do mais atrasado para o menos; o programa
-- reordena do mesmo jeito. O programa usa a função, e não uma consulta direta na tabela, porque o PostgREST devolve no máximo 1000 linhas por
-- consulta e aqui só importam os pedidos com saldo, que o banco separa sozinho.
--
-- Segurança, igual às outras funções:
--  * "security invoker": roda com os direitos de QUEM CHAMOU, então a RLS vale e cada conta vê só o que é dela;
--  * "set search_path = ''": só enxerga o que está escrito com o schema (public.pedidos...);
--  * só quem fez login executa: o execute é tirado de public/anon e dado só a authenticated.
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.
-- Pode rodar de novo sem estragar nada ("create or replace").
create or replace function public.contas_a_receber()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'dia', c.dia,
    'produto', c.produto,
    'quantidade', c.quantidade,
    'valor_total', c.valor_total,
    'pago', c.pago,
    'falta', c.falta,
    'prazo_entrega', c.prazo_entrega,
    'entregue_em', c.entregue_em,
    'mae', c.mae,
    'telefone', c.telefone,
    'crianca', c.crianca,
    'cliente_avulsa', c.cliente_avulsa
  ) order by coalesce(c.entregue_em, c.prazo_entrega), c.criado_em, c.id), '[]'::jsonb)
  from (
    select ped.id,
           ped.criado_em,
           (ped.criado_em at time zone 'America/Sao_Paulo')::date as dia,
           ped.produto, ped.quantidade, ped.valor_total,
           soma.pago,
           ped.valor_total - soma.pago as falta,
           ped.prazo_entrega, ped.entregue_em,
           mae.nome as mae, mae.telefone,
           cri.nome as crianca,
           ped.cliente_avulsa
    from public.pedidos ped
    cross join lateral (
      select coalesce(sum(pag.valor), 0) as pago from public.pagamentos pag where pag.pedido_id = ped.id
    ) soma
    left join public.maes mae on mae.id = ped.mae_id
    left join public.criancas cri on cri.id = ped.crianca_id
    where ped.status = 'ativo' and ped.valor_total - soma.pago > 0
  ) c;
$$;

revoke all on function public.contas_a_receber() from public, anon, authenticated;
grant execute on function public.contas_a_receber() to authenticated;
