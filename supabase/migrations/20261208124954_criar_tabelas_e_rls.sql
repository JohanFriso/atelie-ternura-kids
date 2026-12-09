-- =============================================================================
-- Ateliê Ternura Kids | Etapa 3 | Tabelas e regras de acesso (RLS)
-- =============================================================================
-- A proteção tem duas camadas:
--   1) Permissões de tabela (grant/revoke): o visitante sem login ("anon") não
--      pode nada; quem fez login ("authenticated") pode ler, criar, alterar e apagar.
--   2) RLS (Row Level Security): mesmo logada, a conta só enxerga e mexe nas
--      linhas em que a coluna user_id é o id dela.
--
-- Convenções:
--   * Toda tabela tem user_id (o dono do dado), preenchido sozinho com a conta
--     logada (default auth.uid()).
--   * Dinheiro sempre em numeric(10,2): centavos exatos, sem erro de arredondamento.
--   * Apagar uma conta que tem dados é BLOQUEADO (on delete restrict): ninguém
--     perde tudo sem querer ao excluir um usuário no painel.
--   * Mãe ou criança que já tem pedido NÃO pode ser excluída (protege o histórico
--     de vendas e o dashboard). Sem pedidos, exclui normalmente.
--   * Os nomes das tabelas e colunas não têm acento, para evitar problemas.
-- =============================================================================


-- 1) ATELIÊ: identidade visual (nome, Instagram, logo). Uma linha por conta.
--    O e-mail de acesso não é copiado para cá: vem da própria conta de login.
create table public.atelie (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null unique default auth.uid() references auth.users (id) on delete restrict,
  nome         text not null default '' check (char_length(nome) <= 120),
  instagram    text not null default '' check (char_length(instagram) <= 60),
  logo_caminho text check (char_length(logo_caminho) <= 300),   -- arquivo no Storage (bucket "logos")
  logo_zoom    numeric(5,2) not null default 1 check (logo_zoom > 0 and logo_zoom <= 10),
  logo_x       numeric(6,2) not null default 0,                 -- ajuste de posição da logo
  logo_y       numeric(6,2) not null default 0,
  criado_em    timestamptz not null default now()
);


-- 2) MÃES
create table public.maes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete restrict,
  nome      text not null check (char_length(trim(nome)) between 1 and 120),
  telefone  text not null default '' check (char_length(telefone) <= 40),   -- telefone / WhatsApp
  criado_em timestamptz not null default now()
);
create index maes_user_id_idx on public.maes (user_id);


-- 3) CRIANÇAS: cada uma pertence a uma mãe. Uma mãe pode ter várias.
create table public.criancas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete restrict,
  mae_id     uuid not null references public.maes (id) on delete cascade,
  nome       text not null check (char_length(trim(nome)) between 1 and 120),
  cintura_cm numeric(5,1) check (cintura_cm > 0 and cintura_cm < 200),   -- por enquanto só a cintura
  criado_em  timestamptz not null default now(),
  unique (id, mae_id)   -- permite ao pedido garantir que a criança é filha daquela mãe
);
create index criancas_user_id_idx on public.criancas (user_id);
create index criancas_mae_id_idx on public.criancas (mae_id);


-- 4) PEDIDOS: cada pedido é de UMA criança. Irmãs com vestidos iguais = dois pedidos.
--    etapa: onde o pedido está no quadro de produção (da esquerda para a direita).
--    status: "cancelado" tira a venda do faturamento, do lucro e do "a receber".
create table public.pedidos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete restrict,
  mae_id          uuid not null references public.maes (id) on delete restrict,
  crianca_id      uuid not null,
  produto         text not null check (char_length(trim(produto)) between 1 and 200),
  quantidade      integer not null default 1 check (quantidade > 0),
  valor_total     numeric(10,2) not null check (valor_total >= 0),
  forma_pagamento text not null check (forma_pagamento in ('pix', 'cartao', 'dinheiro')),
  prazo_entrega   date not null,
  etapa           text not null default 'aprovado'
                  check (etapa in ('aprovado', 'em_producao', 'finalizado', 'entregue')),
  status          text not null default 'ativo' check (status in ('ativo', 'cancelado')),
  criado_em       timestamptz not null default now(),
  -- A criança precisa ser filha da mãe do pedido (não deixa misturar mãe e criança de famílias diferentes).
  foreign key (crianca_id, mae_id) references public.criancas (id, mae_id) on delete restrict
);
create index pedidos_user_id_idx on public.pedidos (user_id);
create index pedidos_mae_id_idx on public.pedidos (mae_id);
create index pedidos_crianca_mae_idx on public.pedidos (crianca_id, mae_id);


-- 5) MATERIAIS comprados para cada pedido (nome e valor). O total é somado pelo programa.
create table public.materiais_pedido (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete restrict,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  nome      text not null check (char_length(trim(nome)) between 1 and 120),
  valor     numeric(10,2) not null check (valor >= 0),
  criado_em timestamptz not null default now()
);
create index materiais_pedido_user_id_idx on public.materiais_pedido (user_id);
create index materiais_pedido_pedido_id_idx on public.materiais_pedido (pedido_id);


-- 6) PAGAMENTOS: entrada e quitação. "data" é o dia em que o dinheiro entrou
--    (o faturamento do período conta o dinheiro nesse dia). O padrão usa o horário
--    de Brasília; assim um pagamento às 22h não cai no dia seguinte.
create table public.pagamentos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete restrict,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  valor     numeric(10,2) not null check (valor > 0),
  data      date not null default (now() at time zone 'America/Sao_Paulo')::date,
  tipo      text not null check (tipo in ('entrada', 'quitacao')),
  criado_em timestamptz not null default now()
);
create index pagamentos_user_id_data_idx on public.pagamentos (user_id, data);
create index pagamentos_pedido_id_idx on public.pagamentos (pedido_id);


-- =============================================================================
-- REGRAS DE ACESSO
-- =============================================================================

-- Liga a RLS em todas as tabelas (sem isso, as regras abaixo não valem).
alter table public.atelie           enable row level security;
alter table public.maes             enable row level security;
alter table public.criancas         enable row level security;
alter table public.pedidos          enable row level security;
alter table public.materiais_pedido enable row level security;
alter table public.pagamentos       enable row level security;

-- Uma regra por tabela, valendo para ler, criar, alterar e apagar: só a conta logada,
-- e só nas linhas em que user_id é dela. Usamos "(select auth.uid())" em vez de
-- "auth.uid()" puro porque assim o banco calcula uma vez por consulta (mais rápido).
create policy "dono_acessa" on public.atelie
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dono_acessa" on public.maes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Nas tabelas abaixo, além de ser do dono, a linha só pode apontar para registros
-- que o dono também enxerga (o "exists" é filtrado pela RLS da tabela consultada).
-- Isso impede ligar um pedido seu à mãe ou à criança de outra conta.
create policy "dono_acessa" on public.criancas
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.maes m where m.id = criancas.mae_id)
  );

create policy "dono_acessa" on public.pedidos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.maes m where m.id = pedidos.mae_id)
    and exists (select 1 from public.criancas c where c.id = pedidos.crianca_id)
  );

create policy "dono_acessa" on public.materiais_pedido
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.pedidos p where p.id = materiais_pedido.pedido_id)
  );

create policy "dono_acessa" on public.pagamentos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.pedidos p where p.id = pagamentos.pedido_id)
  );

-- Permissões de tabela (a camada que vem ANTES da RLS), escritas de forma explícita
-- para não depender do padrão do Supabase (que já entrega todas as permissões a "anon" e
-- "authenticated" nas tabelas novas): tira tudo dos dois e devolve só o necessário a quem logou.
revoke all on table
  public.atelie, public.maes, public.criancas,
  public.pedidos, public.materiais_pedido, public.pagamentos
  from anon, authenticated;

grant select, insert, update, delete on table
  public.atelie, public.maes, public.criancas,
  public.pedidos, public.materiais_pedido, public.pagamentos
  to authenticated;
