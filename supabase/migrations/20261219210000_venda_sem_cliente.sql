-- =============================================================================
-- Ateliê Ternura Kids | Venda sem cliente cadastrada (pedido do Johan, 19/12/2026)
-- =============================================================================
-- Às vezes a venda é para quem não está nos Clientes (uma pessoa que só comprou um laço, por exemplo). Ao registrar uma
-- venda antiga, a cliente passa a ser OPCIONAL: pedido sem cliente = pedidos.mae_id VAZIO (null) e pedidos.crianca_id vazio.
--
-- O que muda (três coisas):
--  1) pedidos.mae_id aceita null. A chave estrangeira para maes continua valendo para quem tem cliente (com null, o banco
--     não confere nada).
--  2) Um `check` garante que criança sem cliente não existe: crianca_id preenchido exige mae_id preenchido. (A chave composta
--     (crianca_id, mae_id) só se confere quando os DOIS campos estão preenchidos; sem este check, dava para gravar uma criança
--     de outra cliente com mae_id vazio.)
--  3) A regra de acesso "dono_acessa" exigia que a cliente existisse (`exists (...)`), o que para mae_id vazio é sempre falso:
--     o banco recusaria criar a venda E todo UPDATE dela (quitar, arquivar). A conferência passa a ser "sem cliente OU cliente
--     que a conta enxerga". O resto da regra fica igual; o `alter policy` só troca o `with check`.
--
-- O que NÃO muda: criar_venda_antiga (já recebe p_mae_id e p_crianca_id e grava o que vier; com os dois vazios a venda nasce
-- sem cliente), resumo_vendas (usa left join com as clientes e as crianças, então devolve "mae": null e "crianca": null),
-- excluir_mae_com_pedidos (apaga pelos pedidos da cliente: o pedido sem cliente não é de nenhuma) e exportar_dados (devolve
-- todas as colunas, inclusive um mae_id vazio).
--
-- Compatibilidade: as versões antigas do programa (0.2.6 e anteriores) leem `pedido.maes.nome`, e um pedido sem cliente faria
-- a tela de Produção (se a venda ficar com saldo), o recibo e a ficha dele falharem. Por isso a versão nova do programa tem de
-- estar instalada ANTES de alguém registrar uma venda sem cliente. Esta migração sozinha não atrapalha ninguém.
-- Não é aplicada pelo conector do Claude: o Johan roda este arquivo no SQL Editor do projeto do ateliê.
alter table public.pedidos alter column mae_id drop not null;

alter table public.pedidos
  add constraint pedidos_crianca_exige_mae check (crianca_id is null or mae_id is not null);

alter policy "dono_acessa" on public.pedidos
  with check (
    (select auth.uid()) = user_id
    and (pedidos.mae_id is null or exists (select 1 from public.maes m where m.id = pedidos.mae_id))
    and (pedidos.crianca_id is null or exists (select 1 from public.criancas c where c.id = pedidos.crianca_id))
  );

comment on column public.pedidos.mae_id is
  'A cliente (a mãe) do pedido. Vazio (null) = venda sem cliente cadastrada (só vem de "Registrar venda antiga"); nesse caso crianca_id também é vazio.';
