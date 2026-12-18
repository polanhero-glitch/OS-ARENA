-- P-09 pendente: OS marcada com requires_safety não pode deixar de exigir o registro.
-- A: gestor ativo | B: funcionário do setor
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
select u.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email, 'x'
from (values
  ('00000000-0000-4000-e000-0000000000a1', 'sl.gestor.a@teste.local'),
  ('00000000-0000-4000-e000-0000000000b1', 'sl.func.b@teste.local')
) as u(id, email);

insert into public.sectors (id, name, active) values ('44444444-4444-4444-8444-444444444461', 'Teste Seg Setor', true);
insert into public.categories (id, name, active) values ('55555555-5555-4555-8555-555555555571', 'Teste Seg Categoria', true);
insert into public.locations (id, name, active) values ('66666666-6666-4666-8666-666666666681', 'Teste Seg Local', true);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-e000-0000000000a1', 'Gestor Seg A', 'gestor', null, true, false),
  ('00000000-0000-4000-e000-0000000000b1', 'Funcionario Seg B', 'funcionario', '44444444-4444-4444-8444-444444444461', true, false);

select has_trigger('public', 'work_orders', 'work_orders_lock_requires_safety', 'trigger de trava P-09 existe');
select ok(
  not has_function_privilege('authenticated', 'private.work_orders_lock_requires_safety()', 'execute'),
  'função da trava não é executável por authenticated'
);

-- Gestor A cria uma OS que exige segurança e outra que não exige -------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-0000000000a1","role":"authenticated"}', true);

select lives_ok(
  $$select public.wo_create('77777777-7777-4777-8777-7777777777e1', 'Troca de disjuntor', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'alta', true)$$,
  'gestor cria OS com registro de segurança'
);
select lives_ok(
  $$select public.wo_create('77777777-7777-4777-8777-7777777777e2', 'Pintura de parede', 'Parede do corredor de teste descascando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'normal', false)$$,
  'gestor cria OS sem registro de segurança'
);

-- RPC wo_update: desmarcar é rejeitado ---------------------------------------
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e1', 1, 'Troca de disjuntor', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'alta', false)$$,
  'P0001', 'safety_requirement_locked', 'wo_update não desmarca requires_safety'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e1', 1, 'Troca de disjuntor', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'alta', null)$$,
  'P0001', 'safety_requirement_locked', 'wo_update com valor nulo também não desmarca'
);
select results_eq(
  $$select requires_safety, version from public.work_orders where id = '77777777-7777-4777-8777-7777777777e1'$$,
  $$values (true, 1)$$,
  'OS continua exigindo segurança e sem nova versão'
);

-- Demais edições administrativas continuam permitidas -------------------------
select lives_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e1', 1, 'Troca de disjuntor QD-1', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'urgente', true)$$,
  'gestor edita outros campos mantendo a exigência'
);
-- Marcar (false -> true) continua permitido.
select lives_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e2', 1, 'Pintura de parede', 'Parede do corredor de teste descascando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'normal', true)$$,
  'gestor pode passar a exigir registro de segurança'
);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e2', 2, 'Pintura de parede', 'Parede do corredor de teste descascando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'normal', false)$$,
  'P0001', 'safety_requirement_locked', 'depois de marcada, a exigência também fica travada'
);

-- UPDATE direto: authenticated não tem privilégio -----------------------------
select throws_ok(
  $$update public.work_orders set requires_safety = false where id = '77777777-7777-4777-8777-7777777777e1'$$,
  '42501', null, 'gestor não faz UPDATE direto na tabela'
);

-- OS em andamento: trava vale em qualquer status editável ---------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-0000000000b1","role":"authenticated"}', true);
select lives_ok($$select public.wo_start('77777777-7777-4777-8777-7777777777e1', 2)$$, 'funcionário inicia a OS');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-e000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$select public.wo_update('77777777-7777-4777-8777-7777777777e1', 3, 'Troca de disjuntor QD-1', 'Disjuntor do quadro de teste desarmando.',
    '55555555-5555-4555-8555-555555555571', '44444444-4444-4444-8444-444444444461', '66666666-6666-4666-8666-666666666681',
    null, 'urgente', false)$$,
  'P0001', 'safety_requirement_locked', 'OS em andamento também não perde a exigência'
);

-- Trava é da tabela: mesmo um UPDATE privilegiado (dono do esquema, como gestor) é rejeitado.
reset role;
select throws_ok(
  $$update public.work_orders set requires_safety = false where id = '77777777-7777-4777-8777-7777777777e1'$$,
  'P0001', 'safety_requirement_locked', 'UPDATE privilegiado direto também é rejeitado'
);

select * from finish();
rollback;
