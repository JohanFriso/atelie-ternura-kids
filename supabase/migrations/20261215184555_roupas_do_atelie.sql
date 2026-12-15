-- =============================================================================
-- Tipos de roupas | Ateliê Ternura Kids
-- =============================================================================
-- Aplicada à mão pelo Johan no SQL Editor do Supabase (o conector do Claude estava em outra organização): por isso esta
-- versão não aparece no histórico de migrações do projeto.
-- A ficha de medidas tinha as roupas fixas no programa (Vestido, Blusa, Calça, Short e Saia). Agora a dona do ateliê pode
-- CRIAR roupas (ex.: uma com "Largura" e "Altura") e EDITAR as que existem: o nome da roupa, o nome das medidas e medidas a
-- mais. Não há excluir. A lista fica nesta coluna nova, na linha do ateliê (uma por conta).
--
-- Só ACRESCENTA uma coluna, vazia: `null` = "use as 5 roupas que vêm com o programa" (js/roupas.js, ROUPAS_PADRAO). Nada é
-- apagado nem trocado. As versões antigas do programa não pedem a coluna e continuam funcionando. A RLS do ateliê ("dono
-- acessa") já vale para ela, e a cópia de segurança (exportar_dados, que leva a linha inteira por to_jsonb) já a inclui.
-- O salvar de Minha conta e o salvar das roupas gravam cada um só as próprias colunas (upsert por user_id).
alter table public.atelie
  add column roupas jsonb
    check (roupas is null or (jsonb_typeof(roupas) = 'object' and char_length(roupas::text) <= 20000));

comment on column public.atelie.roupas is
$m$A lista de "Tipo de roupas" da ficha de medidas, montada pelo programa (js/roupas.js). null = as 5 roupas do programa.
Formato:
{ "pecas":  [ { "id": "vestido", "nome": "Vestido", "grupo": "vestido", "so": "menina" }, ... ],   -- as caixinhas, na ordem da tela
  "grupos": { "vestido": [ ["busto", "Busto"], ... ], ... } }                                       -- as medidas: [código, nome]
Os códigos (id, grupo, código da medida) são o que fica gravado em maes.medidas e criancas.medidas; os nomes são só o que
aparece. Calça, Short e Saia apontam para o mesmo grupo (calca_short_saia). O jsonb não guarda a ordem das chaves de um objeto:
a ordem vem só das listas.$m$;
