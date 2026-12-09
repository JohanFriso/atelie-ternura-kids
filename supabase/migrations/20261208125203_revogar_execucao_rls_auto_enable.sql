-- =============================================================================
-- Ateliê Ternura Kids | Etapa 3 | Fecha um aviso do "Security Advisor" do Supabase
-- =============================================================================
-- public.rls_auto_enable() é uma função do próprio Supabase: um gatilho interno que liga a
-- RLS sozinho em toda tabela nova do schema public. Por padrão qualquer um pode executá-la
-- pela API (/rest/v1/rpc/rls_auto_enable), e ninguém precisa disso. Tiramos a permissão.
-- O gatilho continua funcionando (testado): o banco não confere essa permissão quando ele dispara.
-- =============================================================================

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
