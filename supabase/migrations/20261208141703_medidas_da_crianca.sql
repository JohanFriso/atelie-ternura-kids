-- =============================================================================
-- Medidas da criança | Ateliê Ternura Kids
-- =============================================================================
-- A mãe usa duas fichas de medidas em papel:
--   rosa (menina):  Vestido + Blusa + Calça/Short/Saia
--   azul (menino):  Blusa + Calça/Short
-- A criança passa a guardar: qual ficha vale para ela, as medidas, as anotações e a
-- data em que as medidas foram tiradas. A antiga coluna só da cintura sai.

-- Trava de segurança: a troca de colunas só vale com a tabela vazia (era o caso em 08/12/2026).
do $$
begin
  if exists (select 1 from public.criancas) then
    raise exception 'Já existem crianças cadastradas: leve as cinturas para o novo formato antes de rodar esta migração.';
  end if;
end $$;

alter table public.criancas
  drop column cintura_cm,
  add column ficha text not null check (ficha in ('menina', 'menino')),
  add column medidas jsonb not null default '{}'::jsonb
    check (jsonb_typeof(medidas) = 'object' and char_length(medidas::text) <= 4000),
  add column medidas_em date,
  add column anotacoes text check (char_length(anotacoes) <= 2000);

comment on column public.criancas.ficha is
  'Qual ficha de medidas vale para a criança: menina (rosa) ou menino (azul).';
comment on column public.criancas.medidas_em is
  'Dia em que as medidas foram tiradas. O programa mostra "Medidas de dd/mm/aaaa", porque a criança cresce.';
comment on column public.criancas.medidas is
$m$Medidas em centímetros, montadas pelo programa (o banco só confere que é um objeto pequeno).
Formato (os nomes das medidas são os do papel):
{ "pecas": ["vestido", "blusa", "calca", "short", "saia"],      -- caixinhas marcadas
  "vestido": { "busto", "cintura", "circ_braco", "tm_manga", "corpinho", "costas", "tm_saia", "quadril", "circ_pescoco", "punho" },
  "blusa": { "busto", "cintura", "circ_braco", "circ_pescoco", "tm_manga", "tm_blusa", "costas", "manga_longa", "punho" },
  "calca_short_saia": { "cintura", "quadril", "comprimento", "circ_coxa", "gancho_costa", "gancho_frente" } }
Cada medida é um número (até 1 casa decimal). Medida em branco = a chave não existe.
Ficha de menino: só "blusa" e "calca_short_saia" (sem vestido e sem a caixinha "saia").$m$;
