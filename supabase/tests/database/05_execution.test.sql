-- Etapa 5: execução, transições, relatórios, participantes, materiais, fotos e históricos.
-- A: gestor ativo | B, G: funcionários setor 1 | C: funcionário setor 2 | D: inativo setor 1
-- P-09 pendente: OS com requires_safety = true não conclui.
begin;
create extension if not exists pgtap with schema extensions;
select plan(80);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
select u.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email, 'x'
from (values
  ('00000000-0000-4000-c000-0000000000a1', 'ex.gestor.a@teste.local'),
  ('00000000-0000-4000-c000-0000000000b1', 'ex.func.b@teste.local'),
  ('00000000-0000-4000-c000-0000000000b2', 'ex.func.g@teste.local'),
  ('00000000-0000-4000-c000-0000000000c1', 'ex.func.c@teste.local'),
  ('00000000-0000-4000-c000-0000000000d1', 'ex.func.d@teste.local')
) as u(id, email);

insert into public.sectors (id, name, active) values
  ('44444444-4444-4444-8444-444444444451', 'Teste Exec Setor Um', true),
  ('44444444-4444-4444-8444-444444444452', 'Teste Exec Setor Dois', true);
insert into public.categories (id, name, active) values ('55555555-5555-4555-8555-555555555561', 'Teste Exec Categoria', true);
insert into public.locations (id, name, active) values ('66666666-6666-4666-8666-666666666671', 'Teste Exec Local', true);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-c000-0000000000a1', 'Gestor Exec A', 'gestor', null, true, false),
  ('00000000-0000-4000-c000-0000000000b1', 'Funcionario Exec B', 'funcionario', '44444444-4444-4444-8444-444444444451', true, false),
  ('00000000-0000-4000-c000-0000000000b2', 'Funcionario Exec G', 'funcionario', '44444444-4444-4444-8444-444444444451', true, false),
  ('00000000-0000-4000-c000-0000000000c1', 'Funcionario Exec C', 'funcionario', '44444444-4444-4444-8444-444444444452', true, false),
  ('00000000-0000-4000-c000-0000000000d1', 'Funcionario Exec D', 'funcionario', '44444444-4444-4444-8444-444444444451', false, false);

-- Privilégios ---------------------------------------------------------------
select ok(
  not has_table_privilege('authenticated', 'public.work_order_completions', 'insert')
  and not has_table_privilege('authenticated', 'public.work_order_participants', 'insert')
  and not has_table_privilege('authenticated', 'public.work_order_materials', 'insert')
  and not has_table_privilege('authenticated', 'public.work_order_photos', 'insert')
  and not has_table_privilege('authenticated', 'public.work_order_photos', 'update'),
  'authenticated sem DML direto nas tabelas de execução'
);
select ok(
  not has_function_privilege('anon', 'public.wo_start(uuid,integer)', 'execute')
  and not has_function_privilege('anon', 'public.wo_complete(uuid,integer,text)', 'execute')
  and not has_function_privilege('anon', 'public.wo_photo_reserve(uuid,text,integer)', 'execute')
  and not has_function_privilege('anon', 'public.wo_individual_history(uuid)', 'execute'),
  'anon não executa RPCs de execução'
);
select ok(
  not has_function_privilege('authenticated', 'private.wo_photo_expire_reservations()', 'execute'),
  'limpeza de reservas só para service_role'
);
select is((select public from storage.buckets where id = 'os-fotos'), false, 'bucket de fotos é privado');
select is((select file_size_limit from storage.buckets where id = 'os-fotos'), 5242880::bigint, 'bucket limita 5 MB');

-- Fuso de "hoje" -------------------------------------------------------------
select is(private.sp_date('2026-12-19 02:59:59+00'), '2026-12-18'::date, '23:59:59 em SP ainda é o dia anterior');
select is(private.sp_date('2026-12-19 03:00:00+00'), '2026-12-19'::date, '00:00 em SP já é o novo dia');

-- OS de teste ----------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000a1","role":"authenticated"}', true);
select public.wo_create('88888888-8888-4888-8888-888888888881', 'Exec normal', 'OS sem segurança.',
  '55555555-5555-4555-8555-555555555561', '44444444-4444-4444-8444-444444444451', '66666666-6666-4666-8666-666666666671');
select public.wo_create('88888888-8888-4888-8888-888888888882', 'Exec segura', 'OS com segurança.',
  '55555555-5555-4555-8555-555555555561', '44444444-4444-4444-8444-444444444451', '66666666-6666-4666-8666-666666666671',
  null, 'normal', true);
select public.wo_create('88888888-8888-4888-8888-888888888883', 'Exec outro setor', 'OS do setor dois.',
  '55555555-5555-4555-8555-555555555561', '44444444-4444-4444-8444-444444444452', '66666666-6666-4666-8666-666666666671');
select public.wo_create('88888888-8888-4888-8888-888888888884', 'Exec cancelar', 'OS para cancelar.',
  '55555555-5555-4555-8555-555555555561', '44444444-4444-4444-8444-444444444451', '66666666-6666-4666-8666-666666666671');

-- Funcionário B (setor 1) ----------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.wo_start('88888888-8888-4888-8888-888888888883', 1)$$,
  'P0001', 'work_order_not_found', 'funcionário não inicia OS de outro setor');
select throws_ok($$select public.wo_start('88888888-8888-4888-8888-888888888881', 7)$$,
  'P0001', 'version_conflict', 'versão desatualizada gera conflito');
select throws_ok($$select public.wo_pause('88888888-8888-4888-8888-888888888881', 1)$$,
  'P0001', 'invalid_transition', 'não pausa OS aberta');
select throws_ok($$select public.wo_save_execution('88888888-8888-4888-8888-888888888881', 1, 'diag', null)$$,
  'P0001', 'execution_not_editable', 'diagnóstico só após iniciar');
select results_eq($$select version from public.wo_start('88888888-8888-4888-8888-888888888881', 1)$$,
  $$values (2)$$, 'funcionário do setor inicia OS (versão 2)');
select results_eq($$select origin from public.work_order_participants
  where work_order_id = '88888888-8888-4888-8888-888888888881' and user_id = '00000000-0000-4000-c000-0000000000b1'$$,
  $$values ('acao')$$, 'iniciar torna o ator participante automático');
select throws_ok($$select public.wo_start('88888888-8888-4888-8888-888888888881', 2)$$,
  'P0001', 'invalid_transition', 'não inicia OS já em andamento');
select results_eq($$select version from public.wo_save_execution('88888888-8888-4888-8888-888888888881', 2,
  '  Disjuntor desarmado.  ', 'Verificar fiação.')$$, $$values (3)$$, 'salva diagnóstico e observações');
select results_eq($$select diagnosis, observations from public.work_orders where id = '88888888-8888-4888-8888-888888888881'$$,
  $$values ('Disjuntor desarmado.', 'Verificar fiação.')$$, 'texto aparado pelo servidor');
select throws_ok($$select public.wo_save_execution('88888888-8888-4888-8888-888888888881', 3, repeat('x', 4001), null)$$,
  'P0001', 'execution_text_too_long', 'diagnóstico limitado a 4000');
select results_eq($$select version from public.wo_pause('88888888-8888-4888-8888-888888888881', 3, ' Aguardando peça ')$$,
  $$values (4)$$, 'pausa com motivo opcional');
select results_eq($$select status, pause_reason from public.work_orders where id = '88888888-8888-4888-8888-888888888881'$$,
  $$values ('pausada'::public.wo_status, 'Aguardando peça')$$, 'status e motivo de pausa');
select throws_ok($$select public.wo_complete('88888888-8888-4888-8888-888888888881', 4, 'Resumo suficiente aqui')$$,
  'P0001', 'invalid_transition', 'não conclui OS pausada');
select results_eq($$select version from public.wo_resume('88888888-8888-4888-8888-888888888881', 4)$$,
  $$values (5)$$, 'retoma OS pausada');
select is((select pause_reason from public.work_orders where id = '88888888-8888-4888-8888-888888888881'), null, 'retomar limpa motivo de pausa');

-- Participantes e materiais ---------------------------------------------------
select is((select count(*)::int from public.wo_participant_candidates('88888888-8888-4888-8888-888888888881')), 1,
  'candidatos: só funcionários ativos do setor ainda não participantes');
select throws_ok($$select public.wo_add_participant('88888888-8888-4888-8888-888888888881', '00000000-0000-4000-c000-0000000000c1')$$,
  'P0001', 'participant_not_eligible', 'não adiciona funcionário de outro setor');
select throws_ok($$select public.wo_add_participant('88888888-8888-4888-8888-888888888881', '00000000-0000-4000-c000-0000000000d1')$$,
  'P0001', 'participant_not_eligible', 'não adiciona funcionário inativo');
select lives_ok($$select public.wo_add_participant('88888888-8888-4888-8888-888888888881', '00000000-0000-4000-c000-0000000000b2')$$,
  'participante adiciona colega do setor');
select throws_ok($$select public.wo_add_participant('88888888-8888-4888-8888-888888888881', '00000000-0000-4000-c000-0000000000b2')$$,
  'P0001', 'participant_exists', 'participante duplicado rejeitado');
select throws_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888881', 'Fio 2,5mm', 'm', 0)$$,
  'P0001', 'material_quantity_invalid', 'quantidade deve ser positiva');
select throws_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888881', 'x', 'm', 1)$$,
  'P0001', 'material_invalid', 'descrição curta rejeitada');
select lives_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888881', ' Fio 2,5mm ', 'm', 12.5)$$,
  'registra material');
select results_eq($$select description, unit, quantity from public.work_order_materials where work_order_id = '88888888-8888-4888-8888-888888888881'$$,
  $$values ('Fio 2,5mm', 'm', 12.500::numeric)$$, 'material gravado');
select throws_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888883', 'Fio', 'm', 1)$$,
  'P0001', 'work_order_not_found', 'material em OS de outro setor bloqueado');

-- Conclusão ----------------------------------------------------------------------
select throws_ok($$select public.wo_complete('88888888-8888-4888-8888-888888888881', 5, 'curto')$$,
  'P0001', 'summary_required', 'resumo exige 10 caracteres');
select throws_ok($$select public.wo_complete('88888888-8888-4888-8888-888888888881', 5, repeat('x', 4001))$$,
  'P0001', 'summary_too_long', 'resumo limitado a 4000');
select throws_ok($$select public.wo_complete('88888888-8888-4888-8888-888888888881', 4, 'Resumo suficiente aqui')$$,
  'P0001', 'version_conflict', 'conclusão com versão antiga gera conflito');
select results_eq($$select version from public.wo_complete('88888888-8888-4888-8888-888888888881', 5, 'Disjuntor substituído e testado.')$$,
  $$values (6)$$, 'funcionário conclui com resumo');
select results_eq($$select cycle, completed_by from public.work_order_completions where work_order_id = '88888888-8888-4888-8888-888888888881'$$,
  $$values (1, '00000000-0000-4000-c000-0000000000b1'::uuid)$$, 'relatório de conclusão do ciclo 1');
select is((select public.wo_count_concluded_today()), 1, 'concluídas hoje conta a OS (fuso SP)');
select is((select private.wo_count_concluded_on(now() + interval '1 day')), 0, 'amanhã não conta conclusão de hoje');
select throws_ok($$select public.wo_save_execution('88888888-8888-4888-8888-888888888881', 6, 'x', null)$$,
  'P0001', 'work_order_final', 'OS concluída não aceita edição de execução');
select throws_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888881', 'Fita', 'un', 1)$$,
  'P0001', 'work_order_final', 'funcionário não adiciona material em OS concluída');
select throws_ok($$select public.wo_reopen('88888888-8888-4888-8888-888888888881', 6, 'Voltou a falhar')$$,
  'P0001', 'actor_not_active_manager', 'funcionário não reabre');

-- P-09: bloqueio de conclusão com segurança -----------------------------------
select lives_ok($$select public.wo_start('88888888-8888-4888-8888-888888888882', 1)$$, 'inicia OS com segurança');
select throws_ok($$select public.wo_complete('88888888-8888-4888-8888-888888888882', 2, 'Resumo suficiente aqui')$$,
  'P0001', 'safety_checklist_pending', 'P-09 pendente: OS com segurança não conclui');
select is((select count(*)::int from public.work_order_completions where work_order_id = '88888888-8888-4888-8888-888888888882'), 0,
  'nenhum relatório gravado na tentativa bloqueada');

-- Escrita direta continua bloqueada ---------------------------------------------
select throws_ok($$update public.work_orders set status = 'concluida' where id = '88888888-8888-4888-8888-888888888882'$$,
  '42501', null, 'UPDATE direto negado a authenticated');
select throws_ok($$insert into public.work_order_completions (work_order_id, cycle, summary, completed_by)
  values ('88888888-8888-4888-8888-888888888882', 1, 'Resumo forjado aqui', '00000000-0000-4000-c000-0000000000b1')$$,
  '42501', null, 'INSERT direto de relatório negado');

-- RLS de leitura --------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.work_order_completions where work_order_id = '88888888-8888-4888-8888-888888888881'), 0,
  'outro setor não lê relatórios');
select is((select count(*)::int from public.work_order_materials), 0, 'outro setor não lê materiais');
select is((select count(*)::int from public.work_order_participants), 0, 'outro setor não lê participantes');
select throws_ok($$select * from public.wo_individual_history('00000000-0000-4000-c000-0000000000b1')$$,
  'P0001', 'forbidden', 'funcionário não consulta histórico de colega');
select is((select count(*)::int from public.wo_actor_names('88888888-8888-4888-8888-888888888881')), 0,
  'nomes de envolvidos não vazam para outro setor');

-- Gestor: reabertura e segundo ciclo -------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.wo_reopen('88888888-8888-4888-8888-888888888881', 6, 'x')$$,
  'P0001', 'reopen_reason_required', 'reabrir exige motivo');
select results_eq($$select version from public.wo_reopen('88888888-8888-4888-8888-888888888881', 6, 'Voltou a desarmar')$$,
  $$values (7)$$, 'gestor reabre com motivo');
select results_eq($$select status, reopen_reason, reopened_by, completion_count from public.work_orders where id = '88888888-8888-4888-8888-888888888881'$$,
  $$values ('em_andamento'::public.wo_status, 'Voltou a desarmar', '00000000-0000-4000-c000-0000000000a1'::uuid, 1)$$,
  'reabertura registrada e contador preservado');
select is((select public.wo_count_concluded_today()), 0, 'reaberta deixa de contar como concluída hoje');
select is((select count(*)::int from public.work_order_completions where work_order_id = '88888888-8888-4888-8888-888888888881'), 1,
  'relatório anterior preservado');
select results_eq($$select version from public.wo_complete('88888888-8888-4888-8888-888888888881', 7, 'Disjuntor trocado de novo.')$$,
  $$values (8)$$, 'novo ciclo concluído');
select results_eq($$select array_agg(cycle order by cycle) from public.work_order_completions where work_order_id = '88888888-8888-4888-8888-888888888881'$$,
  $$values (array[1, 2])$$, 'dois relatórios imutáveis por ciclo');
select results_eq(
  $$select array_agg(type::text order by id) from public.work_order_events where work_order_id = '88888888-8888-4888-8888-888888888881'$$,
  $$values (array['criada','iniciada','pausada','retomada','concluida','reaberta','concluida'])$$,
  'eventos de todas as transições em ordem');
select is((select note from public.work_order_events where work_order_id = '88888888-8888-4888-8888-888888888881' and type = 'pausada'),
  'Aguardando peça', 'evento de pausa guarda o motivo');
select lives_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888881', 'Etiqueta', 'un', 1)$$,
  'gestor registra material em OS concluída');
select throws_ok($$select public.wo_cancel('88888888-8888-4888-8888-888888888881', 8, 'Cancelar concluída')$$,
  'P0001', 'work_order_final', 'OS concluída não é cancelada');
select lives_ok($$select public.wo_cancel('88888888-8888-4888-8888-888888888884', 1, 'Duplicada')$$, 'cancelamento da Etapa 4 segue funcionando');
select throws_ok($$select public.wo_start('88888888-8888-4888-8888-888888888884', 2)$$,
  'P0001', 'work_order_final', 'cancelada não inicia');
select throws_ok($$select public.wo_add_material('88888888-8888-4888-8888-888888888884', 'Fita', 'un', 1)$$,
  'P0001', 'work_order_final', 'cancelada não recebe material');

-- Histórico individual ---------------------------------------------------------------
select results_eq($$select code is not null, origin, can_open, last_completed_at is not null
  from public.wo_individual_history('00000000-0000-4000-c000-0000000000b2')$$,
  $$values (true, 'manual', true, true)$$, 'gestor vê histórico individual de G');
select is((select count(*)::int from public.wo_actor_names('88888888-8888-4888-8888-888888888881')), 3,
  'nomes incluem gestor, executor e participante manual');

-- Fotos ----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/gif', 10)$$,
  'P0001', 'photo_type_invalid', 'tipo de imagem não permitido');
select throws_ok($$select public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/jpeg', 5242881)$$,
  'P0001', 'photo_too_large', 'foto acima de 5 MB');
select results_eq(
  $$select storage_path like '88888888-8888-4888-8888-888888888882/%.jpg' from public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/jpeg', 1000)$$,
  $$values (true)$$, 'reserva devolve caminho no padrão OS/foto.ext');
select is((select count(*)::int from public.work_order_photos), 0, 'reserva pendente não aparece na leitura');
select throws_ok(
  $$select public.wo_photo_confirm((select id from private.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/png', 10)))$$,
  'P0001', 'photo_upload_missing', 'confirmação sem objeto enviado é rejeitada');
select set_config('test.photo_path', (select storage_path from public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/webp', 10)), true);
select ok(private.photo_can_upload(current_setting('test.photo_path')),
  'policy de upload aceita o caminho reservado pelo próprio usuário');
select ok(not private.photo_can_upload('88888888-8888-4888-8888-888888888882/qualquer.jpg'),
  'policy de upload rejeita caminho não reservado');

-- Limite de 10 fotos (pendentes recentes contam; a reserva do throws_ok foi desfeita).
select lives_ok($$select public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/jpeg', 10)
  from generate_series(1, 8)$$, 'reserva até 10 fotos');
select throws_ok($$select public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/jpeg', 10)$$,
  'P0001', 'photo_limit_reached', '11ª foto rejeitada');

reset role;
select set_config('test.photo_id', (select id::text from public.work_order_photos where status = 'pending' order by created_at limit 1), true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000b2","role":"authenticated"}', true);
select throws_ok($$select public.wo_photo_remove(current_setting('test.photo_id')::uuid)$$,
  'P0001', 'photo_not_found', 'colega não remove reserva alheia');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-c000-0000000000b1","role":"authenticated"}', true);
select ok(private.photo_can_delete(public.wo_photo_remove(current_setting('test.photo_id')::uuid)),
  'autor cancela a própria reserva e pode apagar o objeto');
select lives_ok($$select public.wo_photo_reserve('88888888-8888-4888-8888-888888888882', 'image/jpeg', 10)$$,
  'reserva cancelada libera vaga no limite');
select * from finish();
rollback;
