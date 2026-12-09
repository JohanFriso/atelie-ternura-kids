-- =============================================================================
-- Ateliê Ternura Kids | Etapa 3 | Bucket privado para a logo do ateliê
-- =============================================================================
-- Bucket "logos": privado (nada abre sem login), até 2 MB, só PNG, JPG ou WEBP.
-- SVG fica de fora de propósito, porque pode carregar script.
-- Cada conta só enxerga a própria pasta: logos/<id-da-conta>/<arquivo>.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- storage.foldername(name)[1] é a primeira pasta do caminho do arquivo.
create policy "logos_so_o_dono" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
