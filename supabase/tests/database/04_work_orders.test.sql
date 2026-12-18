-- Etapa 4: OS, eventos, código, cadastros e RLS com usuários fictícios.
-- A: gestor ativo | E: gestor inativo | B: funcionário setor 1 | C: funcionário setor 2
-- D: funcionário inativo (setor 1) | F: funcionário setor 1 com troca de senha pendente
begin;
create extension if not exists pgtap with schema extensions;
select plan(64);

-- Fixtures ------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
select u.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email, 'x'
from (values
  ('00000000-0000-4000-b000-0000000000a1', 'os.gestor.a@teste.local'),
  ('00000000-0000-4000-b000-0000000000e1', 'os.gestor.e@teste.local'),
  ('00000000-0000-4000-b000-0000000000b1', 'os.func.b@teste.local'),
  ('00000000-0000-4000-b000-0000000000c1', 'os.func.c@teste.local'),
  ('00000000-0000-4000-b000-0000000000d1', 'os.func.d@teste.local'),
  ('00000000-0000-4000-b000-0000000000f1', 'os.func.f@teste.local')
) as u(id, email);

insert into public.sectors (id, name, active) values
  ('44444444-4444-4444-8444-444444444441', 'Teste OS Setor Um', true),
  ('44444444-4444-4444-8444-444444444442', 'Teste OS Setor Dois', true),
  ('44444444-4444-4444-8444-444444444443', 'Teste OS Setor Inativo', false);

insert into public.categories (id, name, active) values
  ('55555555-5555-4555-8555-555555555551', 'Teste OS Categoria', true),
  ('55555555-5555-4555-8555-555555555552', 'Teste OS Categoria Inativa', false);

insert into public.locations (id, name, active) values
  ('66666666-6666-4666-8666-666666666661', 'Teste OS Local', true),
  ('66666666-6666-4666-8666-666666666662', 'Teste OS Local Inativo', false);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-b000-0000000000a1', 'Gestor OS A', 'gestor', null, true, false),
  ('00000000-0000-4000-b000-0000000000e1', 'Gestor OS E', 'gestor', null, false, false),
  ('00000000-0000-4000-b000-0000000000b1', 'Funcionario OS B', 'funcionario', '44444444-4444-4444-8444-444444444441', true, false),
  ('00000000-0000-4000-b000-0000000000c1', 'Funcionario OS C', 'funcionario', '44444444-4444-4444-8444-444444444442', true, false),
  ('00000000-0000-4000-b000-0000000000d1', 'Funcionario OS D', 'funcionario', '44444444-4444-4444-8444-444444444441', false, false),
  ('00000000-0000-4000-b000-0000000000f1', 'Funcionario OS F', 'funcionario', '44444444-4444-4444-8444-444444444441', true, true);

-- Estrutura e privilégios -----------------------------------------------------
select ok(
  not has_table_privilege('authenticated', 'private.work_order_counters', 'select')
  and not has_table_privilege('authenticated', 'private.work_order_counters', 'update'),
  'contador anual inacessível para authenticated'
);
select ok(
  not has_table_privilege('authenticated', 'public.work_orders', 'insert')
  and not has_table_privilege('authenticated', 'public.work_orders', 'update')
  and not has_table_privilege('authenticated', 'public.work_orders', 'delete'),
  'authenticated sem DML direto em work_orders'
);
select ok(
  not has_table_privilege('authenticated', 'public.work_order_events', 'insert')
  and not has_table_privilege('authenticated', 'public.work_order_events', 'update')
  and not has_table_privilege('authenticated', 'public.work_order_events', 'delete'),
  'authenticated sem DML em work_order_events'
);
select ok(
  not has_table_privilege('service_role', 'public.work_orders', 'delete')
  and not has_table_privilege('service_role', 'public.work_order_events', 'insert'),
  'nem service_role apaga OS ou insere eventos diretamente'
);
select ok(
  not has_function_privilege('anon', 'public.wo_create(uuid,text,text,uuid,uuid,uuid,text,public.wo_priority,boolean)', 'execute')
  and not has_function_privilege('anon', 'public.wo_cancel(uuid,integer,text)', 'execute'),
  'anon não executa RPCs de OS'
);

-- Código: fuso America/Sao_Paulo, virada de ano e formato --------------------
select is(private.wo_code_year('2027-01-01 02:59:59+00'::timestamptz), 2026, '23:59:59 de 31/12 em São Paulo ainda é 2026');
select is(private.wo_code_year('2027-01-01 03:00:00+00'::timestamptz), 2027, '00:00 de 01/01 em São Paulo já é 2027');
select is(private.wo_format_code(2026, 7), 'OS-2026-0007', 'código com 4 dígitos');
select is(private.wo_format_code(2026, 12345), 'OS-2026-12345', 'código passa de 9999 sem truncar');
select is(private.next_wo_code('2031-01-01 03:00:00+00'::timestamptz), 'OS-2031-0001', 'ano novo reinicia a sequência');
select is(private.next_wo_code('2031-06-01 12:00:00+00'::timestamptz), 'OS-2031-0002', 'sequência anual incrementa');

-- Gestor A cria OS ------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000a1","role":"authenticated"}', true);

select lives_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777771', 'Troca de lâmpada', 'Lâmpada queimada no corredor principal.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661',
    '  Corredor  ', 'alta', true)$$,
  'gestor ativo cria OS'
);
select ok(
  (select code like 'OS-' || to_char(now() at time zone 'America/Sao_Paulo', 'YYYY') || '-%' and code ~ '^OS-[0-9]{4}-[0-9]{4,}$'
   from public.work_orders where id = '77777777-7777-4777-8777-777777777771'),
  'código gerado no banco com o ano corrente'
);
select results_eq(
  $$select created_by, status, version, location_detail, priority from public.work_orders
    where id = '77777777-7777-4777-8777-777777777771'$$,
  $$values ('00000000-0000-4000-b000-0000000000a1'::uuid, 'aberta'::public.wo_status, 1, 'Corredor', 'alta'::public.wo_priority)$$,
  'autor, status inicial e versão definidos pelo servidor'
);
select results_eq(
  $$select code from public.wo_create('77777777-7777-4777-8777-777777777771', 'Outro título qualquer', 'Reenvio com o mesmo UUID.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661')$$,
  $$select code from public.work_orders where id = '77777777-7777-4777-8777-777777777771'$$,
  'reenvio com o mesmo UUID é idempotente e devolve o mesmo código'
);
select results_eq(
  $$select type, actor_id from public.work_order_events where work_order_id = '77777777-7777-4777-8777-777777777771'$$,
  $$values ('criada'::public.wo_event_type, '00000000-0000-4000-b000-0000000000a1'::uuid)$$,
  'evento criada registrado uma única vez na mesma transação'
);
select lives_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777772', 'Vazamento na pia', 'Vazamento constante sob a pia da copa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444442', '66666666-6666-4666-8666-666666666661')$$,
  'gestor cria OS em outro setor'
);
select is(
  (select split_part(code, '-', 3)::int from public.work_orders where id = '77777777-7777-4777-8777-777777777772'),
  (select split_part(code, '-', 3)::int + 1 from public.work_orders where id = '77777777-7777-4777-8777-777777777771'),
  'códigos consecutivos e únicos'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444443', '66666666-6666-4666-8666-666666666661')$$,
  'P0001', 'sector_inactive', 'setor inativo rejeitado'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555552', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661')$$,
  'P0001', 'category_inactive', 'categoria inativa rejeitada'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666662')$$,
  'P0001', 'location_inactive', 'local inativo rejeitado'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Oi', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661')$$,
  '23514', null, 'título curto rejeitado por constraint'
);
select throws_ok(
  $$insert into public.work_orders (id, code, title, description, category_id, sector_id, location_id, created_by, status)
    values ('77777777-7777-4777-8777-777777777779', 'OS-1999-0001', 'Título forjado', 'Descrição forjada longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661',
    '00000000-0000-4000-b000-0000000000b1', 'concluida')$$,
  '42501', null, 'INSERT direto pelo cliente é negado'
);
select throws_ok(
  $$update public.work_orders set status = 'concluida' where id = '77777777-7777-4777-8777-777777777771'$$,
  '42501', null, 'UPDATE direto pelo cliente é negado'
);
select throws_ok(
  $$delete from public.work_orders where id = '77777777-7777-4777-8777-777777777771'$$,
  '42501', null, 'DELETE direto pelo cliente é negado'
);

-- Mesmo um INSERT privilegiado tem código, autor, data e status sobrescritos pelo servidor.
reset role;
insert into public.work_orders (id, code, title, description, category_id, sector_id, location_id, created_by, created_at, status, version)
values ('77777777-7777-4777-8777-777777777773', 'OS-1999-9999', 'Infiltração na parede', 'Mancha de umidade na parede do almoxarifado.',
  '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661',
  '00000000-0000-4000-b000-0000000000b1', '2000-01-01', 'concluida', 99);
select results_eq(
  $$select code <> 'OS-1999-9999', created_by, created_at = now(), status, version from public.work_orders
    where id = '77777777-7777-4777-8777-777777777773'$$,
  $$values (true, '00000000-0000-4000-b000-0000000000a1'::uuid, true, 'aberta'::public.wo_status, 1)$$,
  'código, autor, data, status e versão forjados são substituídos'
);
set local role authenticated;

-- Edição pelo gestor ------------------------------------------------------------
-- A OS foi criada com requires_safety = true; desde a trava P-09 a edição precisa manter a exigência.
select lives_ok(
  $$select public.wo_update('77777777-7777-4777-8777-777777777771', 1, 'Troca de lâmpadas', 'Lâmpada queimada no corredor principal.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444442', '66666666-6666-4666-8666-666666666661',
    null, 'urgente', true)$$,
  'gestor edita OS aberta'
);
select results_eq(
  $$select version, title, sector_id, priority, location_detail from public.work_orders where id = '77777777-7777-4777-8777-777777777771'$$,
  $$values (2, 'Troca de lâmpadas', '44444444-4444-4444-8444-444444444442'::uuid, 'urgente'::public.wo_priority, null::text)$$,
  'edição aplicada e versão incrementada uma vez'
);
select results_eq(
  $$select note from public.work_order_events where work_order_id = '77777777-7777-4777-8777-777777777771' and type = 'setor_alterado'$$,
  $$values ('Teste OS Setor Um → Teste OS Setor Dois')$$,
  'mudança de setor gera evento setor_alterado'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-777777777771', 1, 'Troca de lâmpadas', 'Lâmpada queimada no corredor principal.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444442', '66666666-6666-4666-8666-666666666661',
    null, 'urgente', true)$$,
  'P0001', 'version_conflict', 'versão esperada desatualizada gera conflito'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-777777777771', 2, 'Troca de lâmpadas', 'Lâmpada queimada no corredor principal.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444443', '66666666-6666-4666-8666-666666666661',
    null, 'urgente', true)$$,
  'P0001', 'sector_inactive', 'edição para setor inativo rejeitada'
);

-- Cancelamento ------------------------------------------------------------------------
select throws_ok(
  $$select public.wo_cancel('77777777-7777-4777-8777-777777777772', 1, '   ')$$,
  'P0001', 'cancel_reason_required', 'cancelamento exige justificativa'
);
select lives_ok(
  $$select public.wo_cancel('77777777-7777-4777-8777-777777777772', 1, '  Aberta em duplicidade.  ')$$,
  'gestor cancela OS com justificativa'
);
select results_eq(
  $$select status, canceled_by, cancel_reason, version, canceled_at is not null from public.work_orders
    where id = '77777777-7777-4777-8777-777777777772'$$,
  $$values ('cancelada'::public.wo_status, '00000000-0000-4000-b000-0000000000a1'::uuid, 'Aberta em duplicidade.', 2, true)$$,
  'cancelamento registra ator, data e justificativa'
);
select results_eq(
  $$select type, note from public.work_order_events where work_order_id = '77777777-7777-4777-8777-777777777772' and type = 'cancelada'$$,
  $$values ('cancelada'::public.wo_event_type, 'Aberta em duplicidade.')$$,
  'evento cancelada com a justificativa'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-777777777772', 2, 'Vazamento na pia', 'Vazamento constante sob a pia da copa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444442', '66666666-6666-4666-8666-666666666661',
    null, 'normal', false)$$,
  'P0001', 'work_order_final', 'OS final não pode ser editada'
);
select throws_ok(
  $$select public.wo_cancel('77777777-7777-4777-8777-777777777772', 2, 'Cancelar de novo.')$$,
  'P0001', 'work_order_final', 'OS cancelada não é cancelada de novo'
);

-- Funcionário B (setor 1) ------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000b1","role":"authenticated"}', true);

select results_eq(
  $$select id from public.work_orders where id::text like '77777777-%' order by id$$,
  $$values ('77777777-7777-4777-8777-777777777773'::uuid)$$,
  'funcionário lê somente OS do próprio setor'
);
select is_empty(
  $$select 1 from public.work_orders
    where sector_id = '44444444-4444-4444-8444-444444444442' or title ilike '%lâmpada%' or code like 'OS-%-0001'
      and id <> '77777777-7777-4777-8777-777777777773'$$,
  'filtros e pesquisa não vazam OS de outro setor'
);
select is_empty(
  $$select 1 from public.work_order_events
    where work_order_id in ('77777777-7777-4777-8777-777777777771', '77777777-7777-4777-8777-777777777772')$$,
  'funcionário não lê eventos de OS de outro setor'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661')$$,
  'P0001', 'actor_not_active_manager', 'funcionário não cria OS'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-777777777773', 1, 'Infiltração na parede', 'Mancha de umidade na parede do almoxarifado.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661',
    null, 'baixa', false)$$,
  'P0001', 'actor_not_active_manager', 'funcionário não edita OS'
);
select throws_ok(
  $$select public.wo_cancel('77777777-7777-4777-8777-777777777773', 1, 'Tentativa indevida.')$$,
  'P0001', 'actor_not_active_manager', 'funcionário não cancela OS'
);
select results_eq(
  $$select full_name from public.wo_actor_names('77777777-7777-4777-8777-777777777773')$$,
  $$values ('Gestor OS A')$$,
  'funcionário obtém só o nome dos atores da OS visível'
);
select is_empty(
  $$select 1 from public.wo_actor_names('77777777-7777-4777-8777-777777777771')$$,
  'nomes de atores de OS de outro setor não são expostos'
);
select is_empty(
  $$select 1 from public.profiles where id = '00000000-0000-4000-b000-0000000000a1'$$,
  'funcionário continua sem leitura geral de perfis'
);
select results_eq(
  $$select count(*)::int from public.categories where name like 'Teste OS %'$$,
  array[1], 'funcionário lê só categorias ativas'
);
select throws_ok(
  $$insert into public.categories (name, active) values ('Teste OS Categoria B', true)$$,
  '42501', null, 'funcionário não cria categoria'
);

-- Funcionário C (setor 2) -----------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000c1","role":"authenticated"}', true);
select results_eq(
  $$select id from public.work_orders where id::text like '77777777-%' order by id$$,
  $$values ('77777777-7777-4777-8777-777777777771'::uuid), ('77777777-7777-4777-8777-777777777772'::uuid)$$,
  'funcionário do setor 2 lê as OS do setor 2 (inclusive a transferida)'
);
select results_eq(
  $$select count(*)::int from public.work_order_events where work_order_id = '77777777-7777-4777-8777-777777777771'$$,
  array[2], 'funcionário lê o histórico de OS visível'
);

-- Usuários sem acesso --------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000d1","role":"authenticated"}', true);
select is_empty($$select 1 from public.work_orders where id::text like '77777777-%'$$, 'funcionário inativo não lê OS');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000f1","role":"authenticated"}', true);
select is_empty($$select 1 from public.work_orders where id::text like '77777777-%'$$, 'funcionário com troca de senha pendente não lê OS');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000e1","role":"authenticated"}', true);
select is_empty($$select 1 from public.work_orders where id::text like '77777777-%'$$, 'gestor inativo não lê OS');
select is_empty($$select 1 from public.work_order_events where work_order_id::text like '77777777-%'$$, 'gestor inativo não lê eventos');
select throws_ok(
  $$select public.wo_cancel('77777777-7777-4777-8777-777777777773', 1, 'Tentativa indevida.')$$,
  'P0001', 'actor_not_active_manager', 'gestor inativo não cancela OS'
);
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661')$$,
  'P0001', 'actor_not_active_manager', 'gestor inativo não cria OS'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select 1 from public.work_orders$$, '42501', null, 'anon não lê OS');
select throws_ok($$select 1 from public.work_order_events$$, '42501', null, 'anon não lê eventos');
select throws_ok(
  $$select public.wo_create('77777777-7777-4777-8777-777777777779', 'Título válido', 'Descrição válida e longa.',
    '55555555-5555-4555-8555-555555555551', '44444444-4444-4444-8444-444444444441', '66666666-6666-4666-8666-666666666661')$$,
  '42501', null, 'anon não executa wo_create'
);

-- Imutabilidade (mesmo com papel privilegiado) ---------------------------------------
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-b000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$update public.work_order_events set note = 'alterado' where work_order_id = '77777777-7777-4777-8777-777777777771'$$,
  'P0001', 'work_order_events_immutable', 'eventos não podem ser alterados'
);
select throws_ok(
  $$delete from public.work_order_events where work_order_id = '77777777-7777-4777-8777-777777777771'$$,
  'P0001', 'work_order_events_immutable', 'eventos não podem ser apagados'
);
select throws_ok(
  $$delete from public.work_orders where id = '77777777-7777-4777-8777-777777777773'$$,
  'P0001', 'work_orders_immutable', 'OS não pode ser apagada'
);
select throws_ok(
  $$update public.work_orders set code = 'OS-1999-0001' where id = '77777777-7777-4777-8777-777777777773'$$,
  'P0001', 'immutable_column', 'código não pode ser alterado'
);
select throws_ok(
  $$update public.work_orders set status = 'concluida' where id = '77777777-7777-4777-8777-777777777773'$$,
  'P0001', 'invalid_transition', 'transição fora do escopo da etapa é rejeitada'
);

select * from finish();
rollback;
