-- =============================================================================
-- Teste das regras de acesso (RLS) | Ateliê Ternura Kids
-- =============================================================================
-- Como usar: rode no SQL Editor do Supabase DEPOIS de aplicar as migrações.
-- Cria contas FALSAS (A e B; a C só na parte da Etapa 9; a EA e a EB só na da Etapa 10) dentro de uma transação e simula cada uma.
-- No fim dá um erro de propósito para DESFAZER tudo: nada fica gravado.
-- O relatório aparece na mensagem desse erro; cada linha começa com OK ou FALHOU.
-- Rode de novo sempre que mudar as tabelas ou as regras.
-- =============================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- conta de teste A
  b uuid := gen_random_uuid();   -- conta de teste B
  mae_a uuid;  crianca_a uuid;  pedido_a uuid;
  mae_a2 uuid; crianca_a2 uuid;
  mae_a3 uuid; crianca_a3 uuid;
  novo uuid; outro uuid;
  t text;
  n integer;
  n2 integer;
  soma numeric;
  ok boolean;
  falhou boolean;
  c uuid := gen_random_uuid();   -- conta de teste C (Etapa 9: pedidos com datas e valores conhecidos)
  mae_c uuid;  crianca_c uuid;
  p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid;   -- pedidos da conta C
  j jsonb;                       -- resposta da função resumo_vendas
  h jsonb;                       -- o histórico dentro dessa resposta
  j2 jsonb;                      -- resumo_vendas depois de arquivar um pedido (Etapa 9, ajuste "Arquivar")
  mae_x uuid;  crianca_x uuid;  px1 uuid;  px2 uuid;  px3 uuid;   -- Etapa 9, ajuste "Excluir cliente": a cliente que a função apaga, com os pedidos dela
  mae_y uuid;                    -- ...e uma cliente sem pedidos
  antes jsonb;                   -- resumo_vendas antes e depois dessa exclusão
  depois jsonb;
  res jsonb;                     -- o que a função excluir_mae_com_pedidos devolve
  n3 integer;
  pedido_ad uuid;                -- o pedido da própria cliente (sem criança), no bloco "Pedido da própria cliente"
  mae_z uuid;                    -- ...uma cliente que só tem pedido assim
  mae_b uuid;                    -- ...e uma cliente da conta B, para ele tentar ligar um pedido à criança de A
  r text := '';
begin
  -- Duas contas falsas: só linhas em auth.users (não precisam de senha).
  insert into auth.users (id, aud, role, email)
  values (a, 'authenticated', 'authenticated', 'teste-a@exemplo.invalid'),
         (b, 'authenticated', 'authenticated', 'teste-b@exemplo.invalid');

  ---------------------------------------------------------------------------
  -- Conta A: cria dados normalmente e enxerga o que é dela
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;

  insert into public.atelie (nome) values ('Ateliê A');
  insert into public.maes (nome, telefone) values ('Mãe A', '11999990000') returning id into mae_a;
  insert into public.criancas (mae_id, nome, ficha, medidas, medidas_em, anotacoes)
    values (mae_a, 'Criança A', 'menina', '{"pecas": ["vestido"], "vestido": {"cintura": 52.5}}', current_date, 'Prefere tecido leve')
    returning id into crianca_a;
  insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega)
    values (mae_a, crianca_a, 'Vestido de festa', 1, 350.00, 'pix', current_date + 10) returning id into pedido_a;
  insert into public.materiais_pedido (pedido_id, nome, valor) values (pedido_a, 'Tecido', 80.00);
  insert into public.pagamentos (pedido_id, valor, tipo) values (pedido_a, 100.00, 'entrada');
  insert into storage.objects (bucket_id, name) values ('logos', a::text || '/logo.png');

  select count(*) into n from public.pedidos;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'A enxerga o próprio pedido (veio ' || n || E')\n';

  ---------------------------------------------------------------------------
  -- Conta B tenta ver e mexer nos dados de A
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);

  foreach t in array array['atelie', 'maes', 'criancas', 'pedidos', 'materiais_pedido', 'pagamentos'] loop
    execute format('select count(*) from public.%I', t) into n;
    ok := (n = 0);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não enxerga nada de A em ' || t || ' (veio ' || n || E')\n';
  end loop;

  select count(*) into n from storage.objects where bucket_id = 'logos';
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não enxerga a logo de A (veio ' || n || E')\n';

  update public.maes set nome = 'invadida' where id = mae_a;
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue alterar a mãe de A (linhas alteradas: ' || n || E')\n';

  delete from public.maes where id = mae_a;
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue apagar a mãe de A (linhas apagadas: ' || n || E')\n';

  delete from public.pedidos where id = pedido_a;
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue apagar o pedido de A (linhas apagadas: ' || n || E')\n';

  falhou := false;
  begin insert into public.maes (user_id, nome) values (a, 'enxerto');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue criar uma mãe em nome de A\n';

  falhou := false;
  begin
    insert into public.pedidos (mae_id, crianca_id, produto, valor_total, forma_pagamento, prazo_entrega)
    values (mae_a, crianca_a, 'enxerto', 10, 'pix', current_date);
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue ligar um pedido dele à mãe e à criança de A\n';

  falhou := false;
  begin insert into public.materiais_pedido (pedido_id, nome, valor) values (pedido_a, 'enxerto', 1);
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue pendurar material no pedido de A\n';

  falhou := false;
  begin insert into public.pagamentos (pedido_id, valor, tipo) values (pedido_a, 1, 'entrada');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue lançar pagamento no pedido de A\n';

  falhou := false;
  begin insert into storage.objects (bucket_id, name) values ('logos', a::text || '/invasao.png');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue enviar arquivo para a pasta de A\n';

  ---------------------------------------------------------------------------
  -- Visitante sem login (anon): nada
  ---------------------------------------------------------------------------
  set local role anon;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  falhou := false;
  begin perform count(*) from public.maes;
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue ler as mães\n';

  falhou := false;
  begin insert into public.maes (nome) values ('anonima');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue criar mãe\n';

  falhou := false;
  begin delete from public.pedidos where id = pedido_a;
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue apagar pedido\n';

  ---------------------------------------------------------------------------
  -- Conta A: regras de integridade (as proteções contra erro)
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;

  falhou := false;
  begin delete from public.maes where id = mae_a;
  exception when foreign_key_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Mãe que já tem pedido não pode ser excluída\n';

  insert into public.maes (nome) values ('Mãe A2') returning id into mae_a2;
  insert into public.criancas (mae_id, nome, ficha) values (mae_a2, 'Criança A2', 'menino') returning id into crianca_a2;
  falhou := false;
  begin
    insert into public.pedidos (mae_id, crianca_id, produto, valor_total, forma_pagamento, prazo_entrega)
    values (mae_a, crianca_a2, 'x', 10, 'pix', current_date);
  exception when foreign_key_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Pedido com criança de outra mãe é recusado\n';

  falhou := false;
  begin insert into public.pagamentos (pedido_id, valor, tipo) values (pedido_a, -5, 'entrada');
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Pagamento com valor negativo é recusado\n';

  falhou := false;
  begin update public.pedidos set etapa = 'inventada' where id = pedido_a;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Etapa inválida de pedido é recusada\n';

  -- Criança: a ficha (menina ou menino) é obrigatória; as medidas e as anotações têm formato e tamanho limitados
  falhou := false;
  begin insert into public.criancas (mae_id, nome, ficha) values (mae_a2, 'x', 'outra');
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Criança com ficha que não é menina nem menino é recusada\n';

  falhou := false;
  begin insert into public.criancas (mae_id, nome) values (mae_a2, 'x');
  exception when not_null_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Criança sem ficha é recusada\n';

  falhou := false;
  begin insert into public.criancas (mae_id, nome, ficha, medidas) values (mae_a2, 'x', 'menina', '[1, 2]');
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Medidas que não são um objeto são recusadas\n';

  falhou := false;
  begin insert into public.criancas (mae_id, nome, ficha, medidas) values (mae_a2, 'x', 'menina', jsonb_build_object('lixo', repeat('x', 5000)));
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Medidas grandes demais são recusadas\n';

  falhou := false;
  begin insert into public.criancas (mae_id, nome, ficha, anotacoes) values (mae_a2, 'x', 'menina', repeat('x', 2001));
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Anotações com mais de 2000 letras são recusadas\n';

  -- Cliente (adulta): a ficha de medidas dela tem o mesmo formato e tamanho limitados da criança (sem "ficha" e sem anotações)
  select count(*) into n from public.maes where id = mae_a2 and medidas = '{}'::jsonb and medidas_em is null;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Cliente criada sem medidas começa com {} e sem data (nada marcado)\n';

  falhou := false;
  begin update public.maes set medidas = '[1, 2]' where id = mae_a2;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Cliente com medidas que não são um objeto é recusada\n';

  falhou := false;
  begin update public.maes set medidas = jsonb_build_object('lixo', repeat('x', 5000)) where id = mae_a2;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Cliente com medidas grandes demais é recusada\n';

  falhou := false;
  begin update public.maes set medidas = null where id = mae_a2;
  exception when not_null_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Cliente com medidas nulas é recusada ("nada marcado" é {}, não null)\n';

  -- ...e o que o programa realmente grava tem de ser ACEITO (os limites não podem barrar uso normal)
  -- Ficha cheia: as 25 medidas das três fichas (vestido 10 + blusa 9 + calça/short/saia 6), cada uma com 1 casa decimal
  falhou := false;
  begin
    insert into public.criancas (mae_id, nome, ficha, medidas, medidas_em)
    values (mae_a2, 'Criança com ficha cheia', 'menina',
      '{"pecas": ["vestido", "blusa", "calca", "short", "saia"],
        "vestido": {"busto": 299.9, "cintura": 299.9, "circ_braco": 299.9, "tm_manga": 299.9, "corpinho": 299.9, "costas": 299.9, "tm_saia": 299.9, "quadril": 299.9, "circ_pescoco": 299.9, "punho": 299.9},
        "blusa": {"busto": 299.9, "cintura": 299.9, "circ_braco": 299.9, "circ_pescoco": 299.9, "tm_manga": 299.9, "tm_blusa": 299.9, "costas": 299.9, "manga_longa": 299.9, "punho": 299.9},
        "calca_short_saia": {"cintura": 299.9, "quadril": 299.9, "comprimento": 299.9, "circ_coxa": 299.9, "gancho_costa": 299.9, "gancho_frente": 299.9}}',
      current_date);
  exception when others then falhou := true; end;
  r := r || case when not falhou then 'OK     ' else 'FALHOU ' end || E'Ficha com as 25 medidas preenchidas é aceita\n';

  -- A mesma ficha cheia, agora numa cliente (as 25 medidas das três fichas)
  falhou := false;
  begin
    update public.maes set medidas_em = current_date, medidas =
      '{"pecas": ["vestido", "blusa", "calca", "short", "saia"],
        "vestido": {"busto": 299.9, "cintura": 299.9, "circ_braco": 299.9, "tm_manga": 299.9, "corpinho": 299.9, "costas": 299.9, "tm_saia": 299.9, "quadril": 299.9, "circ_pescoco": 299.9, "punho": 299.9},
        "blusa": {"busto": 299.9, "cintura": 299.9, "circ_braco": 299.9, "circ_pescoco": 299.9, "tm_manga": 299.9, "tm_blusa": 299.9, "costas": 299.9, "manga_longa": 299.9, "punho": 299.9},
        "calca_short_saia": {"cintura": 299.9, "quadril": 299.9, "comprimento": 299.9, "circ_coxa": 299.9, "gancho_costa": 299.9, "gancho_frente": 299.9}}'
    where id = mae_a2;
  exception when others then falhou := true; end;
  r := r || case when not falhou then 'OK     ' else 'FALHOU ' end || E'Cliente com a ficha das 25 medidas preenchida é aceita\n';

  -- Anotação no limite exato (2000 letras)
  falhou := false;
  begin insert into public.criancas (mae_id, nome, ficha, anotacoes) values (mae_a2, 'Criança com anotação longa', 'menino', repeat('x', 2000));
  exception when others then falhou := true; end;
  r := r || case when not falhou then 'OK     ' else 'FALHOU ' end || E'Anotação com exatamente 2000 letras é aceita\n';

  -- Excluir uma mãe SEM pedidos leva junto as fichas das crianças dela (ON DELETE CASCADE)
  delete from public.maes where id = mae_a2;
  get diagnostics n = row_count;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'A consegue excluir uma mãe sem pedidos (linhas apagadas: ' || n || E')\n';
  select count(*) into n from public.criancas where mae_id = mae_a2;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Ao excluir a mãe, as crianças dela vão junto (sobraram ' || n || E')\n';

  falhou := false;
  begin insert into storage.objects (bucket_id, name) values ('logos', b::text || '/invasao.png');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'A não consegue enviar arquivo para a pasta de B\n';

  ---------------------------------------------------------------------------
  -- Etapa 7: data de entrega e as funções criar_pedido / salvar_materiais (conta A)
  ---------------------------------------------------------------------------
  -- A data de entrega só existe quando o pedido está "entregue", e vice-versa
  falhou := false;
  begin update public.pedidos set etapa = 'entregue' where id = pedido_a;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Pedido "entregue" sem data de entrega é recusado\n';

  falhou := false;
  begin update public.pedidos set entregue_em = current_date where id = pedido_a;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Data de entrega num pedido que não está entregue é recusada\n';

  update public.pedidos set etapa = 'entregue', entregue_em = current_date where id = pedido_a;
  get diagnostics n = row_count;
  update public.pedidos set etapa = 'finalizado', entregue_em = null where id = pedido_a;   -- o botão Voltar
  get diagnostics n2 = row_count;
  ok := (n = 1 and n2 = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Entregar (com a data) e voltar (apagando a data) funcionam\n';

  -- criar_pedido: o pedido, a entrada e os materiais de uma vez só
  novo := gen_random_uuid();
  perform public.criar_pedido(novo, mae_a, crianca_a, 'Vestido teste', 2, 350.00, 'pix', current_date + 7, 100.00,
    '[{"nome": "Tule", "valor": 48.50}, {"nome": "Zíper", "valor": 81.50}]');
  select count(*) into n from public.pedidos
    where id = novo and etapa = 'aprovado' and status = 'ativo' and quantidade = 2 and valor_total = 350.00;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'criar_pedido grava o pedido (aprovado e ativo)\n';
  select count(*) into n from public.pagamentos where pedido_id = novo and tipo = 'entrada' and valor = 100.00;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'criar_pedido grava a entrada como pagamento do tipo entrada\n';
  select count(*), coalesce(sum(valor), 0) into n, soma from public.materiais_pedido where pedido_id = novo;
  ok := (n = 2 and soma = 130.00);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'criar_pedido grava os 2 materiais (soma 130,00; veio ' || n || ' e ' || soma || E')\n';

  outro := gen_random_uuid();
  perform public.criar_pedido(outro, mae_a, crianca_a, 'Sem entrada', 1, 80, 'dinheiro', current_date, 0, null);
  select count(*) into n from public.pagamentos where pedido_id = outro;
  select count(*) into n2 from public.materiais_pedido where pedido_id = outro;
  ok := (n = 0 and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Sem entrada e sem materiais: não cria pagamento nem material\n';

  outro := gen_random_uuid();
  falhou := false;
  begin perform public.criar_pedido(outro, mae_a, crianca_a, 'x', 1, 50, 'pix', current_date, 60, '[]');
  exception when check_violation then falhou := true; end;
  select count(*) into n from public.pedidos where id = outro;
  ok := (falhou and n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Entrada maior que o valor total é recusada e nada fica gravado\n';

  -- tudo ou nada: um material inválido desfaz até o pedido e a entrada
  outro := gen_random_uuid();
  falhou := false;
  begin
    perform public.criar_pedido(outro, mae_a, crianca_a, 'x', 1, 50, 'pix', current_date, 10,
      '[{"nome": "bom", "valor": 5}, {"nome": "ruim", "valor": -1}]');
  exception when check_violation then falhou := true; end;
  select count(*) into n from public.pedidos where id = outro;
  select count(*) into n2 from public.pagamentos where pedido_id = outro;
  ok := (falhou and n = 0 and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Tudo ou nada: um material inválido desfaz o pedido e a entrada\n';

  -- repetir o mesmo pedido (a resposta se perdeu e ela tentou de novo): chave repetida, nada duplica
  falhou := false;
  begin
    perform public.criar_pedido(novo, mae_a, crianca_a, 'duplicado', 1, 50, 'pix', current_date, 0, '[{"nome": "dup", "valor": 1}]');
  exception when unique_violation then falhou := true; end;
  select count(*) into n from public.pedidos where id = novo;
  select count(*) into n2 from public.materiais_pedido where pedido_id = novo;
  ok := (falhou and n = 1 and n2 = 2);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Repetir o mesmo pedido dá "chave repetida" e não duplica nada\n';

  insert into public.maes (nome) values ('Mãe A3') returning id into mae_a3;
  insert into public.criancas (mae_id, nome, ficha) values (mae_a3, 'Criança A3', 'menina') returning id into crianca_a3;
  falhou := false;
  begin perform public.criar_pedido(gen_random_uuid(), mae_a, crianca_a3, 'x', 1, 50, 'pix', current_date, 0, '[]');
  exception when foreign_key_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'criar_pedido recusa criança que não é filha da mãe do pedido\n';

  -- salvar_materiais: troca a lista inteira; tudo ou nada
  perform public.salvar_materiais(novo, '[{"nome": "Só um", "valor": 10}]');
  select count(*), coalesce(sum(valor), 0) into n, soma from public.materiais_pedido where pedido_id = novo;
  ok := (n = 1 and soma = 10.00);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'salvar_materiais troca a lista inteira pela nova\n';

  falhou := false;
  begin perform public.salvar_materiais(novo, '[{"nome": "Novo", "valor": 1}, {"nome": "", "valor": 2}]');
  exception when check_violation then falhou := true; end;
  select count(*) into n from public.materiais_pedido where pedido_id = novo and nome = 'Só um';
  ok := (falhou and n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'salvar_materiais: um item inválido desfaz tudo e a lista antiga continua\n';

  perform public.salvar_materiais(novo, '[]');
  select count(*) into n from public.materiais_pedido where pedido_id = novo;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'salvar_materiais com lista vazia apaga todos os materiais\n';
  perform public.salvar_materiais(novo, '[{"nome": "Guardado", "valor": 3}]');

  -- Excluir pedido (botão Excluir do cartão): leva junto os pagamentos e os materiais dele (ON DELETE CASCADE)
  outro := gen_random_uuid();
  perform public.criar_pedido(outro, mae_a, crianca_a, 'Para excluir', 1, 120, 'pix', current_date + 3, 60,
    '[{"nome": "Linha", "valor": 5}]');
  delete from public.pedidos where id = outro;
  get diagnostics n = row_count;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'A consegue excluir o próprio pedido (linhas apagadas: ' || n || E')\n';
  select count(*) into n from public.pagamentos where pedido_id = outro;
  select count(*) into n2 from public.materiais_pedido where pedido_id = outro;
  ok := (n = 0 and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Ao excluir o pedido, os pagamentos e os materiais dele vão junto (sobraram ' || n || ' e ' || n2 || E')\n';

  -- Conta B: não consegue usar as funções nos dados de A
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);

  falhou := false;
  begin perform public.criar_pedido(gen_random_uuid(), mae_a, crianca_a, 'enxerto', 1, 10, 'pix', current_date, 0, '[]');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue criar pedido (pela função) para a mãe e a criança de A\n';

  falhou := false;
  begin perform public.salvar_materiais(novo, '[{"nome": "invasao", "valor": 1}]');
  exception when no_data_found then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue trocar os materiais do pedido de A (para ele o pedido nem existe)\n';

  -- Visitante sem login: nem executa as funções
  set local role anon;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  falhou := false;
  begin perform public.criar_pedido(gen_random_uuid(), mae_a, crianca_a, 'x', 1, 10, 'pix', current_date, 0, '[]');
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue executar criar_pedido\n';

  falhou := false;
  begin perform public.salvar_materiais(novo, '[]');
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue executar salvar_materiais\n';

  -- De volta à conta A: nada do que B e o visitante tentaram mudou os materiais dela
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  select count(*) into n from public.materiais_pedido where pedido_id = novo and nome = 'Guardado';
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Depois das tentativas de B e do visitante, os materiais de A continuam intactos\n';

  ---------------------------------------------------------------------------
  -- Etapa 8: identidade do ateliê (tabela atelie) e logo (bucket logos)
  ---------------------------------------------------------------------------
  -- Conta A. Salvar pela tela é um "upsert" (cria na 1ª vez, atualiza nas outras) que NÃO manda o user_id:
  -- ele vem do login (valor padrão auth.uid()). A linha de A já existe (criada no começo deste teste), então
  -- o upsert tem de ATUALIZAR essa linha e não criar outra. Os números são extremos do que a tela grava.
  insert into public.atelie (nome, instagram, logo_caminho, logo_zoom, logo_x, logo_y)
  values ('Ateliê A salvo pela tela', 'ateliea', a::text || '/logo-1796760032700.webp', 4, -150, 33.33)
  on conflict (user_id) do update set nome = excluded.nome, instagram = excluded.instagram,
    logo_caminho = excluded.logo_caminho, logo_zoom = excluded.logo_zoom, logo_x = excluded.logo_x, logo_y = excluded.logo_y;
  select count(*) into n from public.atelie;
  select count(*) into n2 from public.atelie
    where nome = 'Ateliê A salvo pela tela' and instagram = 'ateliea' and logo_zoom = 4 and logo_x = -150 and logo_y = 33.33;
  ok := (n = 1 and n2 = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Salvar de novo (upsert) atualiza o ateliê de A e não cria outra linha (linhas: ' || n || ', com os valores novos: ' || n2 || E')\n';

  falhou := false;
  begin insert into public.atelie (nome) values ('segunda linha');   -- insert simples, sem o "on conflict"
  exception when unique_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Uma conta não consegue ter duas linhas de ateliê\n';

  falhou := false;
  begin update public.atelie set logo_zoom = 0;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Zoom da logo igual a zero é recusado\n';

  falhou := false;
  begin update public.atelie set logo_zoom = 10.01;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Zoom da logo acima de 10 é recusado\n';

  falhou := false;
  begin update public.atelie set nome = repeat('x', 121);
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Nome do ateliê com mais de 120 letras é recusado\n';

  falhou := false;
  begin update public.atelie set instagram = repeat('x', 61);
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Instagram com mais de 60 letras é recusado\n';

  falhou := false;
  begin update public.atelie set logo_caminho = repeat('x', 301);
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Caminho da logo com mais de 300 letras é recusado\n';

  -- Armazenamento (conta A): a tela envia para "<id da conta>/logo-<hora>.<extensão>"
  falhou := false;
  begin insert into storage.objects (bucket_id, name) values ('logos', a::text || '/logo-1796760032700.webp');
  exception when others then falhou := true; end;
  r := r || case when not falhou then 'OK     ' else 'FALHOU ' end || E'A consegue enviar a logo para a própria pasta (com o nome que a tela monta)\n';

  falhou := false;
  begin insert into storage.objects (bucket_id, name) values ('logos', 'solta.png');   -- fora de qualquer pasta
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'A não consegue enviar arquivo fora da pasta da própria conta\n';

  falhou := false;
  begin update storage.objects set name = b::text || '/movido.png' where bucket_id = 'logos' and name = a::text || '/logo.png';
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'A não consegue mover o próprio arquivo para a pasta de B\n';

  -- Conta B salva o ateliê dela pelo mesmo upsert: cria a linha DELA, sem tocar na de A
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);

  insert into public.atelie (nome) values ('Ateliê B')
  on conflict (user_id) do update set nome = excluded.nome;
  select count(*) into n from public.atelie;
  select count(*) into n2 from public.atelie where nome = 'Ateliê B';
  ok := (n = 1 and n2 = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B salva o próprio ateliê (upsert) e só enxerga a própria linha (linhas visíveis: ' || n || ', dela: ' || n2 || E')\n';

  -- O upsert não serve para invadir: com o user_id de A ele esbarraria na linha de A, que B não pode alterar
  falhou := false;
  begin insert into public.atelie (user_id, nome) values (a, 'invasão')
    on conflict (user_id) do update set nome = excluded.nome;
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue sobrescrever o ateliê de A com um upsert\n';

  update public.atelie set nome = 'invadido' where user_id = a;
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue alterar o ateliê de A (linhas alteradas: ' || n || E')\n';

  n := 0;
  begin
    update storage.objects set name = b::text || '/roubado.png' where bucket_id = 'logos' and name = a::text || '/logo.png';
    get diagnostics n = row_count;
  exception when others then n := 0; end;   -- recusar com erro também vale
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue mover o arquivo da logo de A (linhas alteradas: ' || n || E')\n';

  -- De volta à conta A: nada do que B tentou mudou o ateliê nem a logo dela
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  select count(*) into n from public.atelie where nome = 'Ateliê A salvo pela tela';
  select count(*) into n2 from public.atelie;
  ok := (n = 1 and n2 = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Depois das tentativas de B, o ateliê de A continua intacto (linhas: ' || n2 || ', com o nome de A: ' || n || E')\n';
  select count(*) into n from storage.objects where bucket_id = 'logos' and name = a::text || '/logo.png';
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Depois das tentativas de B, o arquivo da logo de A continua no lugar\n';

  -- Tipos de roupas (coluna atelie.roupas): a tela grava a lista por um upsert que manda SÓ essa coluna
  insert into public.atelie (roupas) values ('{"pecas": [], "grupos": {}}'::jsonb)
  on conflict (user_id) do update set roupas = excluded.roupas;
  select count(*) into n from public.atelie where roupas = '{"pecas": [], "grupos": {}}'::jsonb and nome = 'Ateliê A salvo pela tela';
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Salvar a lista de roupas (upsert só com ela) não mexe no nome do ateliê de A\n';

  falhou := false;
  begin update public.atelie set roupas = '[]'::jsonb;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Lista de roupas que não é um objeto é recusada\n';

  falhou := false;
  begin update public.atelie set roupas = jsonb_build_object('x', repeat('x', 20000));
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Lista de roupas com mais de 20000 letras é recusada\n';

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  update public.atelie set roupas = '{"pecas": [], "grupos": {"invadido": []}}'::jsonb where user_id = a;
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue alterar a lista de roupas de A (linhas alteradas: ' || n || E')\n';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);

  -- Visitante sem login: não lê nem grava o ateliê, não vê nem envia logo
  set local role anon;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  falhou := false;
  begin perform count(*) from public.atelie;
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue ler o ateliê\n';

  falhou := false;
  begin insert into public.atelie (nome) values ('anonima') on conflict (user_id) do update set nome = excluded.nome;
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue salvar o ateliê (upsert)\n';

  n := 0;
  begin select count(*) into n from storage.objects where bucket_id = 'logos';
  exception when others then n := 0; end;   -- recusar com erro também vale
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Visitante sem login não enxerga nenhuma logo (veio ' || n || E')\n';

  falhou := false;
  begin insert into storage.objects (bucket_id, name) values ('logos', a::text || '/anonima.png');
  exception when others then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue enviar arquivo para a pasta de A\n';

  ---------------------------------------------------------------------------
  -- Etapa 9: tela Vendas (função resumo_vendas) e cancelar venda
  ---------------------------------------------------------------------------
  -- Conta C: uma terceira conta falsa, só para ter pedidos com datas e valores conhecidos (as contas A e B
  -- já foram mexidas por muitos testes acima). Criar a conta pede o papel original, por isso o reset role.
  reset role;
  insert into auth.users (id, aud, role, email)
  values (c, 'authenticated', 'authenticated', 'teste-c@exemplo.invalid');
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', c::text, true);
  set local role authenticated;

  insert into public.maes (nome) values ('Mãe C') returning id into mae_c;
  insert into public.criancas (mae_id, nome, ficha) values (mae_c, 'Criança C', 'menina') returning id into crianca_c;

  -- Cinco pedidos em volta de março de 2026. O criado_em vai em UTC de propósito, para testar as bordas do
  -- dia em Brasília (UTC-3):
  --   p1  10/03  ativo      R$ 300,00 (1 un., pix)       materiais 80,00; entrada 100,00 em 10/03 e quitação 200,00 em 05/04
  --   p2  20/03  ativo      R$ 150,00 (3 un., dinheiro)  materiais 40,00; entrada 50,00 em 20/03 (faltam 100,00)
  --   p3  15/03  CANCELADO  R$ 500,00                    materiais 100,00; entrada 200,00 em 15/03
  --   p4  28/02 às 21h em Brasília (= 01/03 às 00h em UTC)  ativo  R$ 80,00; sem materiais; entrada 30,00 em 02/03
  --       (o PEDIDO é de fevereiro, mas o PAGAMENTO é de março; faltam 50,00)
  --   p5  31/03 às 22h em Brasília (= 01/04 às 01h em UTC)  ativo  R$ 60,00; sem materiais nem pagamento (falta tudo)
  insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, status, criado_em)
  values (mae_c, crianca_c, 'C pedido 1', 1, 300.00, 'pix', date '2026-04-10', 'ativo', timestamptz '2026-03-10 15:00:00+00')
  returning id into p1;
  insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, status, criado_em)
  values (mae_c, crianca_c, 'C pedido 2', 3, 150.00, 'dinheiro', date '2026-04-10', 'ativo', timestamptz '2026-03-20 15:00:00+00')
  returning id into p2;
  insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, status, criado_em)
  values (mae_c, crianca_c, 'C pedido 3', 1, 500.00, 'pix', date '2026-04-10', 'cancelado', timestamptz '2026-03-15 15:00:00+00')
  returning id into p3;
  insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, status, criado_em)
  values (mae_c, crianca_c, 'C pedido 4', 1, 80.00, 'pix', date '2026-04-10', 'ativo', timestamptz '2026-03-01 00:00:00+00')
  returning id into p4;
  insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, status, criado_em)
  values (mae_c, crianca_c, 'C pedido 5', 1, 60.00, 'pix', date '2026-04-10', 'ativo', timestamptz '2026-04-01 01:00:00+00')
  returning id into p5;

  insert into public.materiais_pedido (pedido_id, nome, valor)
  values (p1, 'Tecido', 50.00), (p1, 'Botões', 30.00), (p2, 'Tecido', 40.00), (p3, 'Tecido', 100.00);
  insert into public.pagamentos (pedido_id, valor, tipo, data)
  values (p1, 100.00, 'entrada', date '2026-03-10'), (p1, 200.00, 'quitacao', date '2026-04-05'),
         (p2, 50.00, 'entrada', date '2026-03-20'),
         (p3, 200.00, 'entrada', date '2026-03-15'),
         (p4, 30.00, 'entrada', date '2026-03-02');

  -- Março inteiro. Contas esperadas (a venda cancelada fica fora de tudo):
  --   vendas      = p1, p2 e p5 = 3                         (p4 é de fevereiro; p3 está cancelado)
  --   lucro       = (300-80) + (150-40) + (60-0) = 390
  --   materiais   = p1 80 + p2 40 + p5 0 = 120              (os 100 do p3 não contam: ele está cancelado)
  --   faturamento = entrada do p1 100 + entrada do p2 50 + entrada do p4 30 = 180   (a quitação do p1 é de abril)
  --   a receber   = p1 0 + p2 100 + p4 50 + p5 60 = 210    (vale para todas as datas)
  j := public.resumo_vendas(date '2026-03-01', date '2026-03-31');
  h := j -> 'historico';
  ok := ((j ->> 'vendas')::int = 3 and (j ->> 'lucro')::numeric = 390.00 and (j ->> 'materiais')::numeric = 120.00
         and (j ->> 'faturamento')::numeric = 180.00 and (j ->> 'a_receber')::numeric = 210.00);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('resumo_vendas em março: 3 vendas, lucro 390,00, materiais 120,00 (sem os do cancelado), faturamento 180,00, a receber 210,00 (veio %s, %s, %s, %s, %s)',
              j ->> 'vendas', j ->> 'lucro', j ->> 'materiais', j ->> 'faturamento', j ->> 'a_receber') || E'\n';

  -- Histórico de março: p5, p2, p3 e p1 (do mais novo para o mais antigo; o cancelado aparece; o p4 não)
  ok := (jsonb_array_length(h) = 4
         and h -> 0 ->> 'id' = p5::text and h -> 1 ->> 'id' = p2::text
         and h -> 2 ->> 'id' = p3::text and h -> 3 ->> 'id' = p1::text);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('O histórico de março traz os 4 pedidos do mês, do mais novo para o mais antigo, com o cancelado e sem o de fevereiro (veio %s linhas)',
              jsonb_array_length(h)) || E'\n';

  -- Conteúdo das linhas: dia em Brasília, nomes, quantidade, forma, valor, quanto já foi pago (em qualquer data), status
  ok := (h -> 0 ->> 'dia' = '2026-03-31' and h -> 0 ->> 'mae' = 'Mãe C' and h -> 0 ->> 'crianca' = 'Criança C'
         and h -> 0 ->> 'produto' = 'C pedido 5' and (h -> 0 ->> 'pago')::numeric = 0
         and (h -> 1 ->> 'quantidade')::int = 3 and h -> 1 ->> 'forma_pagamento' = 'dinheiro'
         and (h -> 1 ->> 'valor_total')::numeric = 150.00 and (h -> 1 ->> 'pago')::numeric = 50.00
         and h -> 1 ->> 'status' = 'ativo' and h -> 2 ->> 'status' = 'cancelado'
         and (h -> 3 ->> 'pago')::numeric = 300.00);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || E'As linhas do histórico trazem dia, mãe, criança, produto, quantidade, forma, valor, quanto já foi pago (inclusive a quitação de abril) e o status\n';

  -- Abril: nenhuma venda (o pedido das 22h de 31/03 é de março), faturamento só com a quitação do p1,
  -- e o "a receber" não muda com o período
  j := public.resumo_vendas(date '2026-04-01', date '2026-04-30');
  ok := ((j ->> 'vendas')::int = 0 and (j ->> 'lucro')::numeric = 0 and (j ->> 'faturamento')::numeric = 200.00
         and (j ->> 'a_receber')::numeric = 210.00 and jsonb_array_length(j -> 'historico') = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('resumo_vendas em abril: 0 vendas, faturamento 200,00 (a quitação), a receber continua 210,00, histórico vazio (veio %s, %s, %s, %s linhas)',
              j ->> 'vendas', j ->> 'faturamento', j ->> 'a_receber', jsonb_array_length(j -> 'historico')) || E'\n';

  -- Fevereiro: o p4 (28/02 às 21h em Brasília) é uma venda de fevereiro e o pagamento dele é de março
  j := public.resumo_vendas(date '2026-02-01', date '2026-02-28');
  ok := ((j ->> 'vendas')::int = 1 and (j ->> 'lucro')::numeric = 80.00 and (j ->> 'faturamento')::numeric = 0
         and jsonb_array_length(j -> 'historico') = 1 and j -> 'historico' -> 0 ->> 'id' = p4::text);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('O pedido das 21h de 28/02 em Brasília (já é 01/03 em UTC) conta em fevereiro, e o pagamento dele só em março (veio %s vendas, faturamento %s)',
              j ->> 'vendas', j ->> 'faturamento') || E'\n';

  -- Um dia só: as duas pontas do período entram, e o dia é o de Brasília (não o de UTC)
  j := public.resumo_vendas(date '2026-03-01', date '2026-03-01');
  ok := ((j ->> 'vendas')::int = 0 and jsonb_array_length(j -> 'historico') = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('Dia 01/03: o pedido que em UTC já é 01/03 às 00h (28/02 em Brasília) não aparece (veio %s vendas)', j ->> 'vendas') || E'\n';

  j := public.resumo_vendas(date '2026-03-31', date '2026-03-31');
  ok := ((j ->> 'vendas')::int = 1 and jsonb_array_length(j -> 'historico') = 1 and j -> 'historico' -> 0 ->> 'id' = p5::text);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('Dia 31/03: o pedido das 22h em Brasília (já é 01/04 em UTC) aparece (veio %s vendas)', j ->> 'vendas') || E'\n';

  -- Cancelar venda (o botão da tela): o status do pedido vira "cancelado"
  update public.pedidos set status = 'cancelado' where id = p2;
  get diagnostics n = row_count;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'C consegue cancelar o próprio pedido (linhas alteradas: ' || n || E')\n';

  -- Depois de cancelar o p2, ele sai de tudo menos do histórico:
  --   vendas = p1 e p5 = 2;  lucro = 220 + 60 = 280;  materiais = 80 + 0 = 80;  faturamento = 100 + 30 = 130;  a receber = 0 + 50 + 60 = 110
  j := public.resumo_vendas(date '2026-03-01', date '2026-03-31');
  ok := ((j ->> 'vendas')::int = 2 and (j ->> 'lucro')::numeric = 280.00 and (j ->> 'materiais')::numeric = 80.00
         and (j ->> 'faturamento')::numeric = 130.00 and (j ->> 'a_receber')::numeric = 110.00
         and jsonb_array_length(j -> 'historico') = 4 and j -> 'historico' -> 1 ->> 'status' = 'cancelado');
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('Venda cancelada sai do faturamento, do lucro, dos materiais, da quantidade e do a receber, mas continua no histórico (veio %s, %s, %s, %s, %s)',
              j ->> 'vendas', j ->> 'lucro', j ->> 'materiais', j ->> 'faturamento', j ->> 'a_receber') || E'\n';

  falhou := false;
  begin update public.pedidos set status = 'inventado' where id = p2;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Status inválido de pedido é recusado\n';

  ---------------------------------------------------------------------------
  -- Etapa 9 (ajuste): "Arquivar" = tirar do quadro de Produção um pedido ENTREGUE, sem apagar nem cancelar nada
  -- (coluna arquivado_em). Usa o p1 da conta C: R$ 300,00 pagos por inteiro (100 + 200).
  ---------------------------------------------------------------------------
  -- Só um pedido entregue pode ser arquivado (o botão só existe na coluna Entregue; o banco repete a regra)
  falhou := false;
  begin update public.pedidos set arquivado_em = current_date where id = p1;   -- o p1 ainda está em "aprovado"
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Pedido que ainda não foi entregue não pode ser arquivado\n';

  -- Entrega o p1 (com a data de entrega, como a tela faz), guarda o resumo de todas as datas e arquiva
  update public.pedidos set etapa = 'entregue', entregue_em = date '2026-04-06' where id = p1;
  j := public.resumo_vendas(date '2000-01-01', date '2100-12-31');   -- antes de arquivar
  update public.pedidos set arquivado_em = current_date where id = p1;
  get diagnostics n = row_count;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'C consegue arquivar o próprio pedido entregue (linhas alteradas: ' || n || E')\n';

  -- Arquivar não mexe em nenhum número da tela Vendas: o resumo (e o histórico) fica idêntico, e o pedido continua ativo
  j2 := public.resumo_vendas(date '2000-01-01', date '2100-12-31');   -- depois de arquivar
  select count(*) into n from public.pedidos where id = p1 and status = 'ativo' and arquivado_em is not null;
  select count(*) into n2 from jsonb_array_elements(j2 -> 'historico') x where x ->> 'id' = p1::text and x ->> 'status' = 'ativo';
  ok := (j = j2 and n = 1 and n2 = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('Arquivar não muda nada em Vendas: o resumo de todas as datas fica idêntico, o pedido continua ativo e no histórico (iguais: %s, ativo: %s, no histórico: %s)',
              j = j2, n, n2) || E'\n';

  -- Pedido arquivado não volta de etapa (o botão Voltar nem aparece para ele; o banco também recusa)
  falhou := false;
  begin update public.pedidos set etapa = 'finalizado', entregue_em = null where id = p1;
  exception when check_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Pedido arquivado não pode voltar de etapa\n';

  -- Um engano se corrige no banco: tirar o arquivado_em devolve o pedido ao quadro (a tela ainda não tem botão para isso)
  update public.pedidos set arquivado_em = null where id = p1;
  get diagnostics n = row_count;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Dá para desarquivar um pedido (linhas alteradas: ' || n || E')\n';

  -- Conta B: não cancela venda de C e, pela função, não enxerga venda nenhuma (nem de A, nem de C)
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);

  update public.pedidos set status = 'cancelado' where id = p1;
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue cancelar o pedido de C (linhas alteradas: ' || n || E')\n';

  update public.pedidos set arquivado_em = current_date where id = p1;   -- o p1 está entregue: só a RLS pode barrar
  get diagnostics n = row_count;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não consegue arquivar o pedido de C (linhas alteradas: ' || n || E')\n';

  j := public.resumo_vendas(date '2000-01-01', date '2100-12-31');
  ok := ((j ->> 'vendas')::int = 0 and (j ->> 'lucro')::numeric = 0 and (j ->> 'materiais')::numeric = 0
         and (j ->> 'faturamento')::numeric = 0
         and (j ->> 'a_receber')::numeric = 0 and jsonb_array_length(j -> 'historico') = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('B chama resumo_vendas e não enxerga nenhuma venda de A nem de C: tudo zero, materiais inclusive (veio %s vendas, materiais %s, a receber %s, %s linhas)',
              j ->> 'vendas', j ->> 'materiais', j ->> 'a_receber', jsonb_array_length(j -> 'historico')) || E'\n';

  -- Conta A: o histórico dela tem só os pedidos dela (nenhum da conta C)
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);

  j := public.resumo_vendas(date '2000-01-01', date '2100-12-31');
  select count(*) into n from public.pedidos;   -- os pedidos que A enxerga (só os dela)
  select count(*) into n2 from jsonb_array_elements(j -> 'historico') x where x ->> 'produto' like 'C pedido %';
  ok := (jsonb_array_length(j -> 'historico') = n and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('O histórico de A traz só os pedidos de A: %s linhas para %s pedidos, e %s pedidos da conta C', jsonb_array_length(j -> 'historico'), n, n2) || E'\n';

  -- Visitante sem login: nem executa a função
  set local role anon;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  falhou := false;
  begin perform public.resumo_vendas(date '2026-03-01', date '2026-03-31');
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue executar resumo_vendas\n';

  falhou := false;
  begin update public.pedidos set arquivado_em = current_date where id = p1;
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue arquivar pedido\n';

  ---------------------------------------------------------------------------
  -- Etapa 9 (ajuste): excluir uma cliente COM os pedidos dela (função excluir_mae_com_pedidos).
  -- A regra da Etapa 3 (cliente ou criança com pedido não se exclui) continua valendo para todo o resto: a função é
  -- o único caminho. Usa uma cliente nova da conta A, com duas crianças e três pedidos: um ativo (com entrada e
  -- material), um cancelado (com entrada) e um entregue e arquivado (quitado, com material).
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;

  insert into public.maes (nome) values ('Mãe X') returning id into mae_x;
  insert into public.criancas (mae_id, nome, ficha) values (mae_x, 'Criança X1', 'menina') returning id into crianca_x;
  insert into public.criancas (mae_id, nome, ficha) values (mae_x, 'Criança X2', 'menino');
  px1 := gen_random_uuid();
  perform public.criar_pedido(px1, mae_x, crianca_x, 'X ativo', 1, 200.00, 'pix', current_date + 5, 50.00, '[{"nome": "Tule", "valor": 10}]');
  px2 := gen_random_uuid();
  perform public.criar_pedido(px2, mae_x, crianca_x, 'X cancelado', 1, 100.00, 'pix', current_date, 20.00, '[]');
  update public.pedidos set status = 'cancelado' where id = px2;
  px3 := gen_random_uuid();
  perform public.criar_pedido(px3, mae_x, crianca_x, 'X arquivado', 1, 80.00, 'dinheiro', current_date, 0, '[{"nome": "Zíper", "valor": 5}]');
  insert into public.pagamentos (pedido_id, valor, tipo) values (px3, 80.00, 'quitacao');
  update public.pedidos set etapa = 'entregue', entregue_em = current_date where id = px3;
  update public.pedidos set arquivado_em = current_date where id = px3;

  antes := public.resumo_vendas(date '2000-01-01', date '2100-12-31');   -- o que a tela Vendas mostrava, de todas as datas
  select count(*) into n3 from public.pedidos where mae_id = mae_a;        -- os pedidos de outra cliente de A: não podem ser tocados

  -- A recusa comum continua: sem a função, cliente ou criança com pedido não se exclui
  falhou := false;
  begin delete from public.maes where id = mae_x;
  exception when foreign_key_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'A recusa comum continua: excluir a cliente direto (sem a função) com pedidos dá erro de chave estrangeira\n';

  falhou := false;
  begin delete from public.criancas where id = crianca_x;
  exception when foreign_key_violation then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'A recusa comum continua para a criança: excluir só a criança que tem pedido dá erro de chave estrangeira\n';

  -- Conta B tenta usar a função na cliente de A: para ele a cliente nem existe
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);

  falhou := false;
  begin perform public.excluir_mae_com_pedidos(mae_x);
  exception when no_data_found then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue excluir a cliente de A pela função (para ele a cliente nem existe)\n';

  -- Visitante sem login: nem executa a função
  set local role anon;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  falhou := false;
  begin perform public.excluir_mae_com_pedidos(mae_x);
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue executar excluir_mae_com_pedidos\n';

  -- De volta à conta A: nada do que B e o visitante tentaram apagou alguma coisa
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;

  select count(*) into n from public.pedidos where mae_id = mae_x;
  select count(*) into n2 from public.criancas where mae_id = mae_x;
  ok := (n = 3 and n2 = 2);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Depois das tentativas de B e do visitante, a cliente de A continua com os 3 pedidos e as 2 crianças (veio ' || n || ' e ' || n2 || E')\n';

  -- A exclui a cliente pela função: ela devolve quantos pedidos e crianças foram apagados
  res := public.excluir_mae_com_pedidos(mae_x);
  ok := ((res ->> 'pedidos')::int = 3 and (res ->> 'criancas')::int = 2);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || format('A exclui a cliente com os pedidos pela função, que devolve quantos foram apagados: 3 pedidos e 2 crianças (veio %s)', res) || E'\n';

  -- Não sobra nada dela: nem a cliente, nem as crianças, os pedidos (ativo, cancelado e arquivado), os pagamentos e os materiais
  select (select count(*) from public.maes where id = mae_x)
       + (select count(*) from public.criancas where mae_id = mae_x)
       + (select count(*) from public.pedidos where mae_id = mae_x)
       + (select count(*) from public.pagamentos where pedido_id in (px1, px2, px3))
       + (select count(*) from public.materiais_pedido where pedido_id in (px1, px2, px3))
    into n;
  ok := (n = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Depois de excluir, não sobra nada da cliente: nem ela, nem as crianças, os pedidos, os pagamentos e os materiais (sobraram ' || n || E')\n';

  -- As vendas dela somem de Vendas: 2 vendas (o cancelado nunca contou), R$ 130,00 de faturamento (50 + 80; a entrada
  -- de 20 era do cancelado) e 3 linhas do histórico, o cancelado e o arquivado inclusive
  depois := public.resumo_vendas(date '2000-01-01', date '2100-12-31');
  ok := ((antes ->> 'vendas')::int - (depois ->> 'vendas')::int = 2
         and (antes ->> 'faturamento')::numeric - (depois ->> 'faturamento')::numeric = 130.00
         and jsonb_array_length(antes -> 'historico') - jsonb_array_length(depois -> 'historico') = 3);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end
    || format('As vendas dela somem de Vendas: 2 vendas, R$ 130,00 de faturamento e 3 linhas do histórico a menos (veio %s, %s e %s)',
              (antes ->> 'vendas')::int - (depois ->> 'vendas')::int,
              (antes ->> 'faturamento')::numeric - (depois ->> 'faturamento')::numeric,
              jsonb_array_length(antes -> 'historico') - jsonb_array_length(depois -> 'historico')) || E'\n';

  -- Outra cliente da mesma conta não é tocada
  select count(*) into n2 from public.pedidos where mae_id = mae_a;
  ok := (n3 > 0 and n2 = n3 and exists (select 1 from public.maes where id = mae_a));
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'Os pedidos de outra cliente de A não são tocados (antes ' || n3 || ', depois ' || n2 || E')\n';

  -- Chamar de novo para a cliente que já foi excluída: "não encontrada"
  falhou := false;
  begin perform public.excluir_mae_com_pedidos(mae_x);
  exception when no_data_found then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Chamar a função de novo para a cliente que já foi excluída dá "não encontrada"\n';

  -- Cliente SEM pedidos também sai pela função, com as crianças
  insert into public.maes (nome) values ('Mãe Y') returning id into mae_y;
  insert into public.criancas (mae_id, nome, ficha) values (mae_y, 'Criança Y', 'menina');
  res := public.excluir_mae_com_pedidos(mae_y);
  select count(*) into n from public.maes where id = mae_y;
  select count(*) into n2 from public.criancas where mae_id = mae_y;
  ok := ((res ->> 'pedidos')::int = 0 and (res ->> 'criancas')::int = 1 and n = 0 and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || format('Cliente sem pedidos também sai pela função, com a criança (veio %s; sobraram %s e %s)', res, n, n2) || E'\n';

  ---------------------------------------------------------------------------
  -- Pedido da PRÓPRIA CLIENTE (adulta), sem criança: pedidos.crianca_id vazio (migração pedido_da_propria_cliente).
  -- A regra de acesso da tabela pedidos confere a linha NOVA em todo INSERT e em todo UPDATE: se ela não aceitasse a criança
  -- vazia, o banco recusaria criar o pedido e também avançar, entregar e arquivar. Já o pedido COM criança continua tendo de
  -- ter uma criança que a conta enxerga (e que seja da cliente: isso é a chave estrangeira, testada lá em cima).
  ---------------------------------------------------------------------------
  antes := public.resumo_vendas(date '2000-01-01', date '2100-12-31');
  pedido_ad := gen_random_uuid();

  -- O programa manda p_crianca_id nulo (a chave tem de existir: o PostgREST acha a função pelos nomes dos argumentos)
  falhou := false;
  begin
    perform public.criar_pedido(pedido_ad, mae_a, null, 'Vestido da própria cliente', 1, 300.00, 'pix', current_date + 7, 100.00,
                                '[{"nome": "Tecido", "valor": 50.00}]'::jsonb);
  exception when others then falhou := true; end;
  select count(*) into n from public.pedidos where id = pedido_ad and mae_id = mae_a and crianca_id is null and status = 'ativo';
  select count(*) into n2 from public.pagamentos where pedido_id = pedido_ad and valor = 100.00 and tipo = 'entrada';
  select count(*) into n3 from public.materiais_pedido where pedido_id = pedido_ad and valor = 50.00;
  ok := (not falhou and n = 1 and n2 = 1 and n3 = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Pedido da própria cliente (sem criança): criar_pedido aceita o p_crianca_id nulo e grava o pedido, a entrada e o material\n';

  -- A tela Vendas conta esse pedido como qualquer outro (1 venda, a entrada de R$ 100,00 e R$ 200,00 ainda a receber) e o lista com a criança vazia
  depois := public.resumo_vendas(date '2000-01-01', date '2100-12-31');
  ok := ((depois ->> 'vendas')::int - (antes ->> 'vendas')::int = 1
         and (depois ->> 'faturamento')::numeric - (antes ->> 'faturamento')::numeric = 100.00
         and (depois ->> 'a_receber')::numeric - (antes ->> 'a_receber')::numeric = 200.00
         and exists (select 1 from jsonb_array_elements(depois -> 'historico') x
                      where (x ->> 'id')::uuid = pedido_ad and jsonb_typeof(x -> 'crianca') = 'null'
                        and x ->> 'mae' = (select nome from public.maes where id = mae_a)));
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Vendas conta o pedido sem criança (1 venda, R$ 100,00 de entrada, R$ 200,00 a receber) e o lista no histórico com a criança vazia\n';

  -- Conta B: não cria pedido sem criança na cliente de A (a regra confere que a CLIENTE é da conta, mesmo sem criança)...
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);

  falhou := false;
  begin perform public.criar_pedido(gen_random_uuid(), mae_a, null, 'enxerto', 1, 10.00, 'pix', current_date, 0, '[]'::jsonb);
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não consegue criar um pedido sem criança na cliente de A\n';

  -- ...nem enxerga ou altera o pedido sem criança de A
  select count(*) into n from public.pedidos where id = pedido_ad;
  update public.pedidos set produto = 'invadido' where id = pedido_ad;
  get diagnostics n2 = row_count;
  ok := (n = 0 and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'B não enxerga nem altera o pedido sem criança de A (viu ' || n || ', alterou ' || n2 || E')\n';

  -- ...e a folga da regra é SÓ para a criança vazia: com a cliente dele, B não liga um pedido a uma criança que não enxerga.
  -- Tem de ser a regra de acesso a recusar (ela vem antes da chave estrangeira), por isso o erro esperado é o de permissão.
  insert into public.maes (nome) values ('Mãe de B') returning id into mae_b;
  falhou := false;
  begin
    insert into public.pedidos (mae_id, crianca_id, produto, valor_total, forma_pagamento, prazo_entrega)
    values (mae_b, crianca_a, 'enxerto', 10, 'pix', current_date);
  exception when insufficient_privilege then falhou := true; end;
  r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'B não liga um pedido da cliente dele a uma criança de A (a regra de acesso ainda confere a criança, quando há uma)\n';

  -- De volta à conta A: o pedido sem criança anda pelo quadro, é entregue e arquivado (cada UPDATE passa pela regra de acesso)
  -- e nada do que B tentou o mudou (o produto continua o mesmo)
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);

  falhou := false;
  begin
    update public.pedidos set etapa = 'em_producao' where id = pedido_ad;
    update public.pedidos set etapa = 'entregue', entregue_em = current_date where id = pedido_ad;
    update public.pedidos set arquivado_em = current_date where id = pedido_ad;
  exception when others then falhou := true; end;
  select count(*) into n from public.pedidos
   where id = pedido_ad and etapa = 'entregue' and entregue_em = current_date and arquivado_em = current_date and produto = 'Vestido da própria cliente';
  ok := (not falhou and n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'O pedido sem criança avança de etapa, é entregue e arquivado, e nada do que B tentou o mudou\n';

  -- Excluir o pedido sem criança leva junto a entrada e o material (ON DELETE CASCADE), como em qualquer pedido
  delete from public.pedidos where id = pedido_ad;
  get diagnostics n = row_count;
  select count(*) into n2 from public.pagamentos where pedido_id = pedido_ad;
  select count(*) into n3 from public.materiais_pedido where pedido_id = pedido_ad;
  ok := (n = 1 and n2 = 0 and n3 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'O pedido sem criança pode ser excluído, e leva junto a entrada e o material\n';

  -- Uma cliente que só tem pedido da própria cliente (nenhuma criança) também sai pela função excluir_mae_com_pedidos
  insert into public.maes (nome) values ('Mãe Z') returning id into mae_z;
  perform public.criar_pedido(gen_random_uuid(), mae_z, null, 'Vestido Z', 1, 100.00, 'pix', current_date, 0, '[]'::jsonb);
  res := public.excluir_mae_com_pedidos(mae_z);
  select count(*) into n from public.maes where id = mae_z;
  select count(*) into n2 from public.pedidos where mae_id = mae_z;
  ok := ((res ->> 'pedidos')::int = 1 and (res ->> 'criancas')::int = 0 and n = 0 and n2 = 0);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || format('Cliente que só tem pedido sem criança sai pela função excluir_mae_com_pedidos (veio %s; sobraram %s e %s)', res, n, n2) || E'\n';

  ---------------------------------------------------------------------------
  -- Etapa 10: exportar_dados(), a função da cópia de segurança
  ---------------------------------------------------------------------------
  -- Bloco com variáveis próprias: a conta EA tem dados em todas as tabelas e a conta EB tem uma cliente só dela.
  reset role;
  declare
    ea uuid := gen_random_uuid();
    eb uuid := gen_random_uuid();
    e_mae uuid;  e_mae2 uuid;  e_crianca uuid;  e_crianca2 uuid;
    e_p1 uuid;  e_p2 uuid;  e_p3 uuid;  e_p4 uuid;
    tabela text;
    amostra jsonb;
    k integer;
    copia_a jsonb;       -- a cópia da conta EA
    copia_b jsonb;       -- a cópia da conta EB
    copia_volta jsonb;   -- a cópia de EA depois de apagar tudo e recolocar os dados a partir da primeira cópia
  begin
    insert into auth.users (id, aud, role, email)
    values (ea, 'authenticated', 'authenticated', 'teste-ea@exemplo.invalid'),
           (eb, 'authenticated', 'authenticated', 'teste-eb@exemplo.invalid');

    -- EB cria uma cliente (antes de EA, para provar que ela não vai parar na cópia de EA)
    perform set_config('request.jwt.claims', json_build_object('sub', eb, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', eb::text, true);
    set local role authenticated;
    insert into public.maes (nome) values ('Cliente de EB');

    -- EA cria dados em todas as tabelas, com os casos mais difíceis: dinheiro com centavos, data, JSON dentro do JSON,
    -- pedido cancelado, pedido entregue e arquivado e pedido da própria cliente (sem criança: crianca_id vazio)
    perform set_config('request.jwt.claims', json_build_object('sub', ea, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', ea::text, true);
    insert into public.atelie (nome, instagram, logo_caminho, logo_zoom, logo_x, logo_y)
      values ('Ateliê Cópia', 'ateliecopia', ea::text || '/logo-1.png', 1.5, -3.25, 4.75);
    insert into public.maes (nome, telefone, medidas, medidas_em)
      values ('Mãe Cópia 1', '11999990001', '{"pecas": ["blusa"], "blusa": {"busto": 88.5}}', date '2026-12-03') returning id into e_mae;
    insert into public.maes (nome) values ('Mãe Cópia 2') returning id into e_mae2;
    insert into public.criancas (mae_id, nome, ficha, medidas, medidas_em, anotacoes)
      values (e_mae, 'Criança Cópia 1', 'menina', '{"pecas": ["vestido"], "vestido": {"cintura": 52.5}}', date '2026-12-01', 'Gosta de tecido leve')
      returning id into e_crianca;
    insert into public.criancas (mae_id, nome, ficha) values (e_mae2, 'Criança Cópia 2', 'menino') returning id into e_crianca2;
    insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega)
      values (e_mae, e_crianca, 'Vestido cópia 1', 1, 350.50, 'pix', date '2026-12-20') returning id into e_p1;
    insert into public.pedidos (mae_id, crianca_id, produto, quantidade, valor_total, forma_pagamento, prazo_entrega, status)
      values (e_mae, e_crianca, 'Vestido cópia 2 (cancelado)', 2, 120.00, 'dinheiro', date '2026-12-21', 'cancelado') returning id into e_p2;
    insert into public.pedidos (mae_id, crianca_id, produto, valor_total, forma_pagamento, prazo_entrega, etapa, entregue_em, arquivado_em)
      values (e_mae2, e_crianca2, 'Terno cópia (entregue e arquivado)', 80.00, 'cartao', date '2026-12-05', 'entregue', date '2026-12-04', date '2026-12-06')
      returning id into e_p3;
    insert into public.pedidos (mae_id, produto, valor_total, forma_pagamento, prazo_entrega)
      values (e_mae, 'Vestido da própria cliente (sem criança)', 200.00, 'pix', date '2026-12-22') returning id into e_p4;
    insert into public.materiais_pedido (pedido_id, nome, valor)
      values (e_p1, 'Tecido', 80.25), (e_p1, 'Botões', 12.00), (e_p3, 'Linha', 3.10);
    insert into public.pagamentos (pedido_id, valor, tipo, data)
      values (e_p1, 100.00, 'entrada', date '2026-12-02'), (e_p1, 250.50, 'quitacao', date '2026-12-15'), (e_p3, 80.00, 'entrada', date '2026-12-01');

    -- A cópia de EA: um objeto com as 6 partes
    copia_a := public.exportar_dados();
    ok := (jsonb_typeof(copia_a) = 'object'
           and (select array_agg(chave order by chave) from jsonb_object_keys(copia_a) chave)
               = array['atelie', 'criancas', 'maes', 'materiais_pedido', 'pagamentos', 'pedidos']);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'exportar_dados devolve um objeto com as 6 partes: atelie, criancas, maes, materiais_pedido, pagamentos e pedidos\n';

    -- ...com tudo o que é de EA, e nada de EB
    ok := (jsonb_array_length(copia_a -> 'maes') = 2 and jsonb_array_length(copia_a -> 'criancas') = 2
           and jsonb_array_length(copia_a -> 'pedidos') = 4 and jsonb_array_length(copia_a -> 'materiais_pedido') = 3
           and jsonb_array_length(copia_a -> 'pagamentos') = 3 and copia_a -> 'atelie' ->> 'nome' = 'Ateliê Cópia'
           and not exists (select 1 from jsonb_array_elements(copia_a -> 'maes') jm where jm ->> 'nome' = 'Cliente de EB'));
    r := r || case when ok then 'OK     ' else 'FALHOU ' end
      || format('A cópia de EA traz o que é dela (2 clientes, 2 crianças, 4 pedidos, 3 materiais, 3 pagamentos e o ateliê) e nada de EB (veio %s, %s, %s, %s, %s)',
                jsonb_array_length(copia_a -> 'maes'), jsonb_array_length(copia_a -> 'criancas'), jsonb_array_length(copia_a -> 'pedidos'),
                jsonb_array_length(copia_a -> 'materiais_pedido'), jsonb_array_length(copia_a -> 'pagamentos')) || E'\n';

    -- Cada linha vem inteira: todas as colunas de cada tabela, nem uma a mais, nem uma a menos
    foreach tabela in array array['atelie', 'maes', 'criancas', 'pedidos', 'materiais_pedido', 'pagamentos'] loop
      amostra := case when jsonb_typeof(copia_a -> tabela) = 'array' then copia_a -> tabela -> 0 else copia_a -> tabela end;
      select count(*) into k from information_schema.columns col
       where col.table_schema = 'public' and col.table_name = tabela and not (amostra ? col.column_name::text);
      ok := (k = 0
             and (select count(*) from jsonb_object_keys(amostra))
               = (select count(*) from information_schema.columns col where col.table_schema = 'public' and col.table_name = tabela));
      r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'A cópia leva todas as colunas de ' || tabela || E' (e só elas)\n';
    end loop;

    -- Os valores chegam como estão no banco
    ok := (exists (select 1 from jsonb_array_elements(copia_a -> 'pedidos') jp
                    where (jp ->> 'id')::uuid = e_p1 and (jp ->> 'valor_total')::numeric = 350.50 and jp ->> 'status' = 'ativo' and jp ->> 'prazo_entrega' = '2026-12-20')
       and exists (select 1 from jsonb_array_elements(copia_a -> 'pedidos') jp where (jp ->> 'id')::uuid = e_p2 and jp ->> 'status' = 'cancelado')
       and exists (select 1 from jsonb_array_elements(copia_a -> 'pedidos') jp
                    where (jp ->> 'id')::uuid = e_p3 and jp ->> 'etapa' = 'entregue' and jp ->> 'entregue_em' = '2026-12-04' and jp ->> 'arquivado_em' = '2026-12-06')
       and exists (select 1 from jsonb_array_elements(copia_a -> 'pedidos') jp
                    where (jp ->> 'id')::uuid = e_p4 and (jp ->> 'mae_id')::uuid = e_mae and jsonb_typeof(jp -> 'crianca_id') = 'null'
                      and (jp ->> 'valor_total')::numeric = 200.00)
       and exists (select 1 from jsonb_array_elements(copia_a -> 'criancas') jc
                    where (jc ->> 'id')::uuid = e_crianca and jc -> 'medidas' -> 'vestido' ->> 'cintura' = '52.5' and jc ->> 'anotacoes' = 'Gosta de tecido leve')
       and exists (select 1 from jsonb_array_elements(copia_a -> 'maes') jm
                    where (jm ->> 'id')::uuid = e_mae and jm -> 'medidas' -> 'blusa' ->> 'busto' = '88.5' and jm ->> 'medidas_em' = '2026-12-03')
       and (copia_a -> 'atelie' ->> 'logo_zoom')::numeric = 1.5 and copia_a -> 'atelie' ->> 'logo_caminho' = ea::text || '/logo-1.png'
       and (select sum((jp ->> 'valor')::numeric) from jsonb_array_elements(copia_a -> 'pagamentos') jp) = 430.50
       and (select sum((jm ->> 'valor')::numeric) from jsonb_array_elements(copia_a -> 'materiais_pedido') jm) = 95.35);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Os valores saem como estão no banco: dinheiro com centavos, datas, medidas da criança e da cliente (JSON dentro do JSON), pedido cancelado, pedido entregue e arquivado e pedido sem criança (crianca_id vazio)\n';

    -- Duas cópias seguidas, sem nenhuma mudança no meio, saem iguais (a ordem das linhas é fixa)
    ok := (public.exportar_dados() = copia_a);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Duas cópias seguidas, sem mudança no meio, saem iguais\n';

    -- A cópia de EB: só a cliente dele (e não a de EA), o resto vazio
    perform set_config('request.jwt.claims', json_build_object('sub', eb, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', eb::text, true);
    copia_b := public.exportar_dados();
    ok := (jsonb_array_length(copia_b -> 'maes') = 1 and copia_b -> 'maes' -> 0 ->> 'nome' = 'Cliente de EB'
           and jsonb_typeof(copia_b -> 'atelie') = 'null'
           and jsonb_array_length(copia_b -> 'criancas') = 0 and jsonb_array_length(copia_b -> 'pedidos') = 0
           and jsonb_array_length(copia_b -> 'materiais_pedido') = 0 and jsonb_array_length(copia_b -> 'pagamentos') = 0);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'A cópia de EB traz só a cliente dele: nada do ateliê, das clientes, dos pedidos, dos materiais e dos pagamentos de EA\n';

    -- Visitante sem login: nem executa a função
    set local role anon;
    perform set_config('request.jwt.claims', '', true);
    perform set_config('request.jwt.claim.sub', '', true);
    falhou := false;
    begin perform public.exportar_dados();
    exception when insufficient_privilege then falhou := true; end;
    r := r || case when falhou then 'OK     ' else 'FALHOU ' end || E'Visitante sem login não consegue executar exportar_dados\n';

    -- A cópia tem tudo o que é preciso para refazer os dados: EA apaga tudo, recoloca as linhas da primeira cópia
    -- (na ordem das chaves estrangeiras) e a cópia nova sai idêntica à primeira
    perform set_config('request.jwt.claims', json_build_object('sub', ea, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', ea::text, true);
    set local role authenticated;
    delete from public.pedidos;   -- leva os pagamentos e os materiais (cascade)
    delete from public.maes;      -- leva as crianças (cascade)
    delete from public.atelie;
    select (select count(*) from public.atelie) + (select count(*) from public.maes) + (select count(*) from public.criancas)
         + (select count(*) from public.pedidos) + (select count(*) from public.materiais_pedido) + (select count(*) from public.pagamentos)
      into k;
    ok := (k = 0);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || 'EA apagou tudo o que era dela (sobraram ' || k || E' linhas)\n';

    insert into public.atelie select * from jsonb_populate_record(null::public.atelie, copia_a -> 'atelie');
    insert into public.maes select * from jsonb_populate_recordset(null::public.maes, copia_a -> 'maes');
    insert into public.criancas select * from jsonb_populate_recordset(null::public.criancas, copia_a -> 'criancas');
    insert into public.pedidos select * from jsonb_populate_recordset(null::public.pedidos, copia_a -> 'pedidos');
    insert into public.materiais_pedido select * from jsonb_populate_recordset(null::public.materiais_pedido, copia_a -> 'materiais_pedido');
    insert into public.pagamentos select * from jsonb_populate_recordset(null::public.pagamentos, copia_a -> 'pagamentos');
    copia_volta := public.exportar_dados();
    ok := (copia_volta = copia_a);
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'Recolocando as linhas da cópia (inclusive o pedido sem criança, que passa pela regra de acesso), os dados voltam idênticos: a cópia tem tudo o que é preciso para restaurar\n';

    -- A função roda com os direitos de quem chamou (a RLS vale), só lê (stable), tem search_path vazio e só a conta logada executa
    select count(*) into k from pg_proc
      where oid = 'public.exportar_dados()'::regprocedure and not prosecdef and provolatile = 's' and proconfig @> array['search_path=""'];
    ok := (k = 1
           and has_function_privilege('authenticated', 'public.exportar_dados()', 'execute')
           and not has_function_privilege('anon', 'public.exportar_dados()', 'execute'));
    r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'exportar_dados é "security invoker", só lê, tem search_path vazio e só a conta logada pode executar\n';
  end;

  ---------------------------------------------------------------------------
  -- Fim: volta ao papel original, confere o bucket e desfaz TUDO com um erro de propósito
  ---------------------------------------------------------------------------
  reset role;

  -- A função resumo_vendas roda com os direitos de quem chamou (a RLS vale), com search_path vazio,
  -- e só a conta logada tem permissão de executar
  select count(*) into n from pg_proc
    where oid = 'public.resumo_vendas(date, date)'::regprocedure and not prosecdef and proconfig @> array['search_path=""'];
  ok := (n = 1
         and has_function_privilege('authenticated', 'public.resumo_vendas(date, date)', 'execute')
         and not has_function_privilege('anon', 'public.resumo_vendas(date, date)', 'execute'));
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'resumo_vendas é "security invoker", tem search_path vazio e só a conta logada pode executar\n';

  -- O mesmo vale para a função que exclui a cliente com os pedidos (excluir_mae_com_pedidos)
  select count(*) into n from pg_proc
    where oid = 'public.excluir_mae_com_pedidos(uuid)'::regprocedure and not prosecdef and proconfig @> array['search_path=""'];
  ok := (n = 1
         and has_function_privilege('authenticated', 'public.excluir_mae_com_pedidos(uuid)', 'execute')
         and not has_function_privilege('anon', 'public.excluir_mae_com_pedidos(uuid)', 'execute'));
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'excluir_mae_com_pedidos é "security invoker", tem search_path vazio e só a conta logada pode executar\n';

  -- O bucket "logos" tem de continuar privado, com limite de 2 MB e só PNG, JPG e WEBP
  select count(*) into n from storage.buckets
    where id = 'logos' and public = false and file_size_limit = 2097152
      and allowed_mime_types @> array['image/png', 'image/jpeg', 'image/webp'] and cardinality(allowed_mime_types) = 3;
  ok := (n = 1);
  r := r || case when ok then 'OK     ' else 'FALHOU ' end || E'O bucket "logos" é privado, tem limite de 2 MB e aceita só PNG, JPG e WEBP\n';

  -- O total vem na última linha: confira que não há nenhum FALHOU e que o número de OK é o esperado (está no README)
  raise exception E'\n=== RESULTADO DO TESTE DE RLS ===\n%\nTotal: % OK e % FALHOU\n(erro de propósito, para desfazer tudo: nada foi gravado)', r,
    (select count(*) from regexp_split_to_table(r, E'\n') l where l like 'OK %'),
    (select count(*) from regexp_split_to_table(r, E'\n') l where l like 'FALHOU %');
end $$;
