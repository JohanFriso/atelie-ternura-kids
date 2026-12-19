-- =============================================================================
-- Ateliê Ternura Kids | Etapa 3A (Financeiro) | Despesas avulsas
-- =============================================================================
-- O dinheiro que SAI do ateliê além dos materiais dos pedidos: aluguel, luz, embalagem, frete, divulgação, impostos... Cada linha
-- é uma despesa com a data, a categoria, uma descrição (opcional) e o valor. A tela Financeiro lista as do mês e, nas próximas
-- partes, entra na conta "Entrou / Saiu / Sobrou".
--
-- Segurança, igual à das outras tabelas:
--  * user_id é a conta dona da linha (o padrão é a conta logada) e a regra "dono_acessa" só deixa ler, criar, alterar e apagar
--    as linhas dela (uma conta nunca enxerga as despesas de outra);
--  * as permissões de tabela são ditas de forma explícita: tira tudo de anon e authenticated e devolve só o necessário a quem logou.
--
-- A categoria é um texto livre de 1 a 60 letras: a lista de opções da janela fica no programa (src/js/despesas.js), e mudar essa lista
-- não pede mexer no banco (e uma despesa antiga de uma categoria que saiu da lista continua aparecendo).
--
-- A cópia de segurança (exportar_dados) passa a levar as despesas também: é a mesma função, com uma parte a mais ("despesas").
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.
create table public.despesas (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete restrict,
  data      date not null,   -- o dia da despesa: ela conta no mês dessa data
  categoria text not null check (char_length(trim(categoria)) between 1 and 60),
  descricao text check (descricao is null or char_length(trim(descricao)) between 1 and 200),
  valor     numeric(10,2) not null check (valor > 0),
  criado_em timestamptz not null default now()
);
create index despesas_user_id_data_idx on public.despesas (user_id, data);

alter table public.despesas enable row level security;

create policy "dono_acessa" on public.despesas
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.despesas from anon, authenticated;
grant select, insert, update, delete on table public.despesas to authenticated;

-- A cópia de segurança: a mesma função da migração 20261209110941, com a parte "despesas" a mais.
create or replace function public.exportar_dados()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'atelie',           (select to_jsonb(t) from public.atelie t),   -- no máximo uma linha por conta (user_id é único)
    'maes',             (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.maes t),
    'criancas',         (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.criancas t),
    'pedidos',          (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.pedidos t),
    'materiais_pedido', (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.materiais_pedido t),
    'pagamentos',       (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.pagamentos t),
    'despesas',         (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.despesas t)
  );
$$;

revoke all on function public.exportar_dados() from public, anon, authenticated;
grant execute on function public.exportar_dados() to authenticated;
