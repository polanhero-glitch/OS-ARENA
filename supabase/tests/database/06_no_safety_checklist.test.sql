-- D-017: a V1 não tem checklist, formulário nem registro de segurança operacional.
-- Prova que o campo legado e as travas foram removidos e que o fluxo normal segue íntegro.
-- A: gestor ativo | B: funcionário do setor
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
select u.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email, 'x'
from (values
  ('00000000-0000-4000-e000-0000000000a1', 'ns.gestor.a@teste.local'),
  ('00000000-0000-4000-e000-0000000000b1', 'ns.func.b@teste.local')
) as u(id, email);

insert into public.sectors (id, name, active) values ('44444444-4444-4444-8444-444444444461', 'Teste D017 Setor', true);
insert into public.categories (id, name, active) values ('55555555-5555-4555-8555-555555555571', 'Teste D017 Categoria', true);
insert into public.locations (id, name, active) values ('66666666-6666-4666-8666-666666666681', 'Teste D017 Local', true);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-e000-0000000000a1', 'Gestor D017 A', 'gestor', null, true, false),
  ('00000000-0000-4000-e000-0000000000b1', 'Funcionario D017 B', 'funcionario', '44444444-4444-4444-8444-444444444461', true, false);

-- Esquema: nada de segurança operacional sobrou ------------------------------
select hasnt_column('public', 'work_orders', 'requires_safety', 'coluna requires_safety removida');
select hasnt_trigger('public', 'work_orders', 'work_orders_lock_requires_safety', 'trigger de trava removido');
select hasnt_function('private', 'work_orders_lock_requires_safety', 'função da trava removida');
select hasnt_function('public', 'wo_create',
  array['uuid','text','text','uuid','uuid','uuid','text','wo_priority','boolean'], 'wo_create antigo (com boolean) não existe');
select hasnt_function('public', 'wo_update',
  array['uuid','integer','text','text','uuid','uuid','uuid','text','wo_priority','boolean'], 'wo_update antigo (com boolean) não existe');
select is_empty(
  $$select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and (p.prosrc ilike '%safety%' or pg_get_function_arguments(p.oid) ilike '%safety%')$$,
  'nenhuma função ou parâmetro menciona safety'
);
select ok(
  has_function_privilege('authenticated', 'public.wo_create(uuid,text,text,uuid,uuid,uuid,text,public.wo_priority)', 'execute')
  and has_function_privilege('authenticated', 'public.wo_update(uuid,integer,text,text,uuid,uuid,uuid,text,public.wo_priority)', 'execute'),
  'authenticated executa wo_create/wo_update novos'
);
select ok(
  not has_function_privilege('anon', 'public.wo_create(uuid,text,text,uuid,uuid,uuid,text,public.wo_priority)', 'execute')
  and not has_function_privilege('anon', 'public.wo_update(uuid,integer,text,text,uuid,uuid,uuid,text,public.wo_priority)', 'execute'),
  'anon não executa wo_create/wo_update'
);
select ok(
  not has_function_privilege('anon', 'private.wo_create(uuid,text,text,uuid,uuid,uuid,text,public.wo_priority)', 'execute')
  and not has_function_privilege('anon', 'private.wo_update(uuid,integer,text,text,uuid,uuid,uuid,text,public.wo_priority)', 'execute')
  and (select prosecdef from pg_proc where oid = 'private.wo_create(uuid,text,text,uuid,uuid,uuid,text,public.wo_priority)'::regprocedure),
  'implementações private: definer e fechadas a anon (mesmo desenho da Etapa 4)'
);
select is(
  (select prosecdef from pg_proc where oid = 'public.wo_create(uuid,text,text,uuid,uuid,uuid,text,public.wo_priority)'::regprocedure),
  false, 'wo_create público segue SECURITY INVOKER'
);

-- Gestor cria e edita sem campo de checklist -----------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-0000000000a1","role":"authenticated"}', true);

select lives_ok(
  $$select public.wo_create('77777777-7777-4777-8777-7777777777e1', 'Troca de disjuntor', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    'Quadro QD-1', 'alta')$$,
  'gestor cria OS sem campo de segurança'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-7777777777e9', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'normal', true)$$,
  '42883', null, 'chamada com o parâmetro legado não existe mais'
);
select lives_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e1', 1, 'Troca de disjuntor QD-1', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    'Quadro QD-1', 'urgente')$$,
  'gestor edita OS sem campo de segurança'
);
select results_eq(
  $$select version, title, priority from public.work_orders where id = '77777777-7777-4777-8777-7777777777e1'$$,
  $$values (2, 'Troca de disjuntor QD-1', 'urgente'::public.wo_priority)$$,
  'edição aplicada com versão incrementada'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e1', 1, 'Troca de disjuntor QD-1', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    'Quadro QD-1', 'urgente')$$,
  'P0001', 'version_conflict', 'controle de versão preservado'
);

-- Funcionário executa e conclui normalmente ---------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-0000000000b1","role":"authenticated"}', true);

select results_eq($$select version from public.wo_start('77777777-7777-4777-8777-7777777777e1', 2)$$, $$values (3)$$, 'funcionário inicia');
select results_eq($$select version from public.wo_pause('77777777-7777-4777-8777-7777777777e1', 3, 'Aguardando peça')$$, $$values (4)$$, 'funcionário pausa');
select results_eq($$select version from public.wo_resume('77777777-7777-4777-8777-7777777777e1', 4)$$, $$values (5)$$, 'funcionário retoma');
select results_eq(
  $$select version from public.wo_complete('77777777-7777-4777-8777-7777777777e1', 5, 'Disjuntor substituído e testado.')$$,
  $$values (6)$$, 'conclusão normal sem safety_checklist_pending'
);
select results_eq(
  $$select status, completion_count from public.work_orders where id = '77777777-7777-4777-8777-7777777777e1'$$,
  $$values ('concluida'::public.wo_status, 1)$$, 'OS concluída sem aprovação do gestor'
);
select results_eq(
  $$select cycle, completed_by from public.work_order_completions where work_order_id = '77777777-7777-4777-8777-7777777777e1'$$,
  $$values (1, '00000000-0000-4000-e000-0000000000b1'::uuid)$$, 'relatório do ciclo 1 gravado'
);
select is(
  (select count(*)::int from public.work_order_participants
   where work_order_id = '77777777-7777-4777-8777-7777777777e1' and user_id = '00000000-0000-4000-e000-0000000000b1'),
  1, 'executor registrado como participante'
);
select throws_ok(
  $$update public.work_orders set status = 'concluida' where id = '77777777-7777-4777-8777-7777777777e1'$$,
  '42501', null, 'UPDATE direto continua negado'
);

-- Gestor reabre e o segundo ciclo também conclui ----------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-0000000000a1","role":"authenticated"}', true);
select results_eq($$select version from public.wo_reopen('77777777-7777-4777-8777-7777777777e1', 6, 'Voltou a desarmar')$$,
  $$values (7)$$, 'gestor reabre');
select results_eq($$select version from public.wo_complete('77777777-7777-4777-8777-7777777777e1', 7, 'Disjuntor trocado de novo.')$$,
  $$values (8)$$, 'segundo ciclo conclui sem trava de segurança');
select results_eq(
  $$select array_agg(type::text order by id) from public.work_order_events where work_order_id = '77777777-7777-4777-8777-7777777777e1'$$,
  $$values (array['criada','iniciada','pausada','retomada','concluida','reaberta','concluida'])$$,
  'histórico completo das transições'
);

-- Matriz de transições preservada mesmo para papel privilegiado ----------------------
reset role;
select throws_ok(
  $$update public.work_orders set title = 'Troca de disjuntor QD-1 revisada' where id = '77777777-7777-4777-8777-7777777777e1'$$,
  'P0001', 'work_order_final', 'trigger de atualização segue protegendo OS concluída'
);
select ok(
  not exists (select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
              where t.tgrelid = 'public.work_orders'::regclass and not t.tgisinternal and p.prosrc ilike '%safety%'),
  'nenhum trigger de work_orders trata segurança'
);

select * from finish();
rollback;
