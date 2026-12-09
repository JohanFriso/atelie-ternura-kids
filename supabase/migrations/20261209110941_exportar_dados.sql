-- =============================================================================
-- Ateliê Ternura Kids | Etapa 10 | Cópia de segurança: a função exportar_dados()
-- =============================================================================
-- Todo dia o programa guarda uma cópia de tudo num arquivo no computador (pasta Documentos). Esta função entrega os
-- dados dessa cópia: UMA resposta com todas as linhas de todas as tabelas da conta.
--
-- Por que uma função, e não ler tabela por tabela?
--  * o PostgREST devolve no máximo 1000 linhas por consulta: com o tempo os pagamentos passariam disso e a cópia sairia
--    incompleta, sem nenhum aviso;
--  * é UMA consulta só, então a cópia é uma "foto" de um único instante: não mistura dados de antes e de depois de uma alteração.
--
-- Cada linha vai inteira (to_jsonb), sem lista de colunas escrita à mão: uma coluna que uma etapa futura criar entra na
-- cópia sozinha, e a cópia nunca fica "para trás" das tabelas. As listas saem em ordem fixa (criado_em, id): duas
-- cópias sem nenhuma mudança no meio saem iguais.
--
-- Devolve: {"atelie": {...} ou null, "maes": [...], "criancas": [...], "pedidos": [...], "materiais_pedido": [...], "pagamentos": [...]}
-- A logo (a imagem) não vai: ela fica no armazenamento de arquivos; a cópia leva só o caminho dela (logo_caminho).
--
-- Segurança, igual às outras funções:
--  * "security invoker": roda com os direitos de QUEM CHAMOU, então a RLS vale: cada conta só exporta o que é dela;
--  * "set search_path = ''": só enxerga o que está escrito com o schema (public.pedidos...);
--  * só quem fez login executa: o execute é tirado de public/anon e dado só a authenticated.
create function public.exportar_dados()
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
    'pagamentos',       (select coalesce(jsonb_agg(to_jsonb(t) order by t.criado_em, t.id), '[]'::jsonb) from public.pagamentos t)
  );
$$;

-- O Supabase entrega todo execute novo a anon e authenticated: tiramos de todos e devolvemos só a authenticated.
revoke all on function public.exportar_dados() from public, anon, authenticated;
grant execute on function public.exportar_dados() to authenticated;
