-- =============================================================================
-- Ateliê Ternura Kids | Pedido da própria cliente (adulta), sem criança
-- =============================================================================
-- Até aqui todo pedido era de UMA criança (pedidos.crianca_id era obrigatório). A dona do ateliê às vezes atende
-- também a própria cliente (uma adulta, que tem a ficha de medidas dela em maes.medidas), e o pedido dela não tem
-- criança. A partir desta migração, pedidos.crianca_id VAZIO (null) = "pedido da própria cliente". O pedido de
-- criança continua igual: criança preenchida e filha da cliente do pedido.
--
-- O que muda (só duas coisas):
--  1) pedidos.crianca_id aceita null. A chave estrangeira composta (crianca_id, mae_id) continua valendo para o
--     pedido de criança; quando um dos campos dela é nulo o banco não confere a chave (é o comportamento normal
--     da chave composta, MATCH SIMPLE), e mae_id continua obrigatório e conferido.
--  2) A regra de acesso "dono_acessa" da tabela pedidos exigia que a criança existisse (`exists (...)`), o que para
--     uma criança vazia é sempre falso: o banco recusaria criar o pedido E também todo UPDATE dele (avançar no
--     quadro, quitar, arquivar). A conferência passa a ser "sem criança OU criança que a conta enxerga". O resto da
--     regra (o pedido ser do dono, a cliente existir) fica igual, e o `alter policy` só troca o `with check`: o
--     `using` e os papéis nem são tocados.
--
-- O que NÃO muda: as funções criar_pedido (um p_crianca_id nulo passa direto), resumo_vendas (já usa left join com
-- as crianças, então devolve "crianca": null), excluir_mae_com_pedidos (apaga pelos pedidos da cliente) e
-- exportar_dados (devolve todas as colunas, inclusive uma crianca_id nula).
--
-- Compatibilidade: esta migração sozinha não atrapalha as versões antigas do programa (0.2.2 e anteriores). O que as
-- quebra é EXISTIR um pedido sem criança: elas leem `pedido.criancas.nome`, e aí a tela de Produção inteira fica
-- atrás de um erro, a ficha da cliente e a impressão desse pedido também. Por isso a versão nova do programa tem de
-- estar instalada antes de alguém criar um pedido da própria cliente.
alter table public.pedidos alter column crianca_id drop not null;

alter policy "dono_acessa" on public.pedidos
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.maes m where m.id = pedidos.mae_id)
    and (pedidos.crianca_id is null or exists (select 1 from public.criancas c where c.id = pedidos.crianca_id))
  );

comment on column public.pedidos.crianca_id is
  'A criança do pedido. Vazio (null) = pedido da própria cliente (adulta), cujas medidas ficam em maes.medidas.';
