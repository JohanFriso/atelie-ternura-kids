-- =============================================================================
-- Medidas da cliente adulta | Ateliê Ternura Kids
-- =============================================================================
-- A dona do ateliê às vezes atende também a própria cliente (uma adulta). A cliente passa a ter a MESMA ficha de
-- medidas da criança: as caixinhas Vestido, Blusa, Calça, Short e Saia, com os mesmos blocos de medidas.
-- Diferenças da criança: não há "Menina ou Menino" (no adulto valem as cinco peças) nem anotações.
--
-- Só ACRESCENTA duas colunas, e nenhuma cliente que já existe ganha medida: todas ficam com `{}` ("nada marcado")
-- até a dona do ateliê preencher. Nada é apagado nem trocado. As versões antigas do programa, que não conhecem as
-- colunas, continuam funcionando (elas pedem só id, nome e telefone). A RLS vale sem mudar nada (ela é por linha), as
-- permissões de tabela cobrem as colunas novas e a cópia de segurança (exportar_dados, que leva a linha inteira) já
-- inclui as duas.
alter table public.maes
  add column medidas jsonb not null default '{}'::jsonb
    check (jsonb_typeof(medidas) = 'object' and char_length(medidas::text) <= 4000),
  add column medidas_em date;

comment on column public.maes.medidas is
$m$Medidas da própria cliente (adulta), em centímetros, no mesmo formato de public.criancas.medidas (veja o comentário de lá).
`{}` = nada marcado. No adulto valem as cinco peças (vestido, blusa, calca, short, saia).$m$;
comment on column public.maes.medidas_em is
  'Dia em que as medidas da cliente foram tiradas. O programa mostra "Medidas de dd/mm/aaaa".';
