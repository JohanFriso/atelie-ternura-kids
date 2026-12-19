-- =============================================================================
-- Ateliê Ternura Kids | Etapa 3B (Financeiro) | Resultado do mês: a função resumo_financeiro
-- =============================================================================
-- Alimenta a parte "Resultado do mês" da tela Financeiro: os três números do mês (Entrou, Saiu, Sobrou) e o gráfico dos últimos 12 meses.
-- A função devolve UMA lista com 12 meses, do mais antigo para o mais novo, terminando no mês de `p_mes` (qualquer dia dele serve:
-- 2026-03-01 e 2026-03-31 dão a mesma resposta). Cada mês é um objeto:
--   { "mes": "2026-03", "entrou": 150.00, "materiais": 87.50, "despesas": 462.50 }
-- O programa faz o resto das contas (Saiu = materiais + despesas; Sobrou = Entrou − Saiu).
--
-- O que cada número conta (os MESMOS critérios da tela Vendas: os dois lados sempre batem):
--  * entrou     o dinheiro recebido no mês: os pagamentos pela DATA do pagamento, só de pedidos ativos (venda cancelada fica de fora,
--               inclusive o que já tinha sido pago). É o "Faturamento" de Vendas;
--  * materiais  o gasto com materiais dos pedidos FEITOS no mês (pelo dia em que o pedido foi criado, no horário de Brasília), só de
--               pedidos ativos. É o "Materiais" de Vendas;
--  * despesas   as despesas avulsas (tabela despesas) pela data da despesa.
-- Mês sem movimento vem com zeros (o gráfico precisa dos 12 meses, mesmo os vazios).
--
-- Segurança, igual às outras funções:
--  * "security invoker": roda com os direitos de QUEM CHAMOU, então a RLS vale e cada conta soma só o que é dela;
--  * "set search_path = ''": só enxerga o que está escrito com o schema (public.pedidos...);
--  * só quem fez login executa: o execute é tirado de public/anon e dado só a authenticated.
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.
-- Pode rodar de novo sem estragar nada ("create or replace").
create or replace function public.resumo_financeiro(p_mes date)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  -- Os 12 meses: `inicio` é o dia 1 do mês e `fim` é o dia 1 do mês seguinte (o mês vai de inicio até fim, sem incluir fim).
  with meses as (
    select (date_trunc('month', p_mes::timestamp) - make_interval(months => n))::date as inicio,
           (date_trunc('month', p_mes::timestamp) - make_interval(months => n - 1))::date as fim
    from generate_series(0, 11) as n
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'mes', to_char(m.inicio, 'YYYY-MM'),
    'entrou', coalesce((
      select sum(pag.valor)
      from public.pagamentos pag
      join public.pedidos ped on ped.id = pag.pedido_id
      where ped.status = 'ativo' and pag.data >= m.inicio and pag.data < m.fim
    ), 0),
    'materiais', coalesce((
      select sum(mat.valor)
      from public.materiais_pedido mat
      join public.pedidos ped on ped.id = mat.pedido_id
      where ped.status = 'ativo'
        and (ped.criado_em at time zone 'America/Sao_Paulo')::date >= m.inicio
        and (ped.criado_em at time zone 'America/Sao_Paulo')::date < m.fim
    ), 0),
    'despesas', coalesce((
      select sum(des.valor)
      from public.despesas des
      where des.data >= m.inicio and des.data < m.fim
    ), 0)
  ) order by m.inicio), '[]'::jsonb)
  from meses m;
$$;

revoke all on function public.resumo_financeiro(date) from public, anon, authenticated;
grant execute on function public.resumo_financeiro(date) to authenticated;
