-- =============================================================================
-- Ateliê Ternura Kids | Etapa 9 (ajuste) | Excluir uma cliente COM os pedidos dela
-- =============================================================================
-- Desde a Etapa 3 o banco RECUSA excluir uma cliente (ou uma criança) que já tem pedido (on delete restrict),
-- para ninguém perder o histórico de vendas sem querer. O Johan pediu um jeito de limpar o cadastro de teste:
-- esta função é o ÚNICO caminho para isso. A recusa continua valendo para todo o resto (excluir só a criança
-- que tem pedido, apagar a linha direto pelo painel...): nenhuma chave estrangeira mudou.
--
-- Quem protege a chamada é o programa: a janela de Clientes mostra tudo o que vai embora (inclusive os pedidos
-- cancelados) e só chama esta função depois que a pessoa digita "confirmar".
--
-- O que a função apaga, tudo dentro de uma transação (ou apaga tudo, ou não apaga nada):
--   1) os pedidos da cliente, de todas as crianças dela (ativos, cancelados e arquivados), junto com os
--      pagamentos e os materiais deles (on delete cascade);
--   2) a cliente, junto com as crianças e as fichas de medidas dela (on delete cascade).
-- As vendas apagadas somem da tela Vendas, inclusive de meses passados (o faturamento é somado dos pagamentos).
-- Devolve quantos pedidos e quantas crianças foram apagados: {"pedidos": 2, "criancas": 1}.
--
-- Segurança, igual às outras funções:
--  * "security invoker": roda com os direitos de QUEM CHAMOU, então a RLS vale: cada conta só apaga o que é
--    dela, e para quem não é a dona a cliente simplesmente não existe;
--  * "set search_path = ''": só enxerga o que está escrito com o schema (public.pedidos...);
--  * só quem fez login executa: o execute é tirado de public/anon e dado só a authenticated.
create function public.excluir_mae_com_pedidos(p_mae_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_criancas integer;
  v_pedidos integer;
begin
  -- A RLS esconde as clientes de outras contas: se ela não aparece aqui, não existe para quem chamou.
  perform 1 from public.maes where id = p_mae_id;
  if not found then
    raise exception 'Cliente não encontrada.' using errcode = 'P0002';
  end if;

  select count(*) into v_criancas from public.criancas where mae_id = p_mae_id;

  delete from public.pedidos where mae_id = p_mae_id;   -- leva os pagamentos e os materiais (cascade)
  get diagnostics v_pedidos = row_count;

  delete from public.maes where id = p_mae_id;          -- leva as crianças (cascade)

  return jsonb_build_object('pedidos', v_pedidos, 'criancas', v_criancas);
end;
$$;

-- O Supabase entrega todo execute novo a anon e authenticated: tiramos de todos e devolvemos só a authenticated.
revoke all on function public.excluir_mae_com_pedidos(uuid) from public, anon, authenticated;
grant execute on function public.excluir_mae_com_pedidos(uuid) to authenticated;
