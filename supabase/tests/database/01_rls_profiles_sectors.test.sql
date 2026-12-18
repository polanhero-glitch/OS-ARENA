-- RLS e privilégios de profiles/sectors com usuários fictícios.
-- A: gestor ativo | B: funcionário setor 1 | C: funcionário setor 2
-- D: funcionário inativo | anon: sem sessão
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

-- Fixtures ------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gestor.a@teste.local', 'x'),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'func.b@teste.local', 'x'),
  ('00000000-0000-4000-a000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'func.c@teste.local', 'x'),
  ('00000000-0000-4000-a000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'func.d@teste.local', 'x');

insert into public.sectors (id, name, active) values
  ('11111111-1111-4111-8111-111111111111', 'Teste Setor Um', true),
  ('22222222-2222-4222-8222-222222222222', 'Teste Setor Dois', true),
  ('33333333-3333-4333-8333-333333333333', 'Teste Setor Inativo', false);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-a000-00000000000a', 'Gestor A', 'gestor', null, true, false),
  ('00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'funcionario', '11111111-1111-4111-8111-111111111111', true, false),
  ('00000000-0000-4000-a000-00000000000c', 'Funcionario C', 'funcionario', '22222222-2222-4222-8222-222222222222', true, false),
  ('00000000-0000-4000-a000-00000000000d', 'Funcionario D', 'funcionario', '11111111-1111-4111-8111-111111111111', false, false);

create temporary table fixture_profiles (id uuid) on commit drop;
insert into fixture_profiles values
  ('00000000-0000-4000-a000-00000000000a'), ('00000000-0000-4000-a000-00000000000b'),
  ('00000000-0000-4000-a000-00000000000c'), ('00000000-0000-4000-a000-00000000000d');
create temporary table fixture_sectors (id uuid) on commit drop;
insert into fixture_sectors values
  ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222'),
  ('33333333-3333-4333-8333-333333333333');
grant select on fixture_profiles, fixture_sectors to authenticated, anon;

-- Estrutura ------------------------------------------------------------------
select ok(
  (select bool_and(c.relrowsecurity) from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'),
  'todas as tabelas de public têm RLS habilitada'
);
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon não usa o schema private');

-- 1. Gestor ativo lê todos os perfis e todos os setores --------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}', true);

select results_eq(
  'select count(*)::int from public.profiles where id in (select id from fixture_profiles)',
  array[4], 'gestor ativo lê todos os perfis (inclusive inativo)'
);
select results_eq(
  'select count(*)::int from public.sectors where id in (select id from fixture_sectors)',
  array[3], 'gestor ativo lê setores ativos e inativos'
);
select lives_ok(
  $$insert into public.sectors (name, active) values ('Teste Setor Novo', true)$$,
  'gestor ativo cria setor'
);

-- 2/3. Funcionário B lê só o próprio perfil ---------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}', true);

select results_eq(
  'select id from public.profiles',
  array['00000000-0000-4000-a000-00000000000b'::uuid], 'funcionário B lê somente o próprio perfil'
);
select is_empty(
  $$select 1 from public.profiles where id = '00000000-0000-4000-a000-00000000000c'$$,
  'funcionário B não lê o perfil de C'
);
select results_eq(
  'select count(*)::int from public.sectors where id in (select id from fixture_sectors)',
  array[2], 'funcionário B lê apenas setores ativos'
);
select is_empty(
  $$select 1 from public.sectors where id = '33333333-3333-4333-8333-333333333333'$$,
  'funcionário B não lê setor inativo'
);

-- 4. B não altera papel, ativo, setor nem perfis alheios -----------------------
select throws_ok(
  $$update public.profiles set role = 'gestor' where id = '00000000-0000-4000-a000-00000000000b'$$,
  '42501', null, 'B não promove a si mesmo via UPDATE'
);
select throws_ok(
  $$update public.profiles set sector_id = '22222222-2222-4222-8222-222222222222' where id = '00000000-0000-4000-a000-00000000000b'$$,
  '42501', null, 'B não troca o próprio setor via UPDATE'
);
select throws_ok(
  $$update public.profiles set active = false where id = '00000000-0000-4000-a000-00000000000c'$$,
  '42501', null, 'B não altera o perfil de C'
);
select throws_ok(
  $$insert into public.profiles (id, full_name, role) values ('00000000-0000-4000-a000-00000000000b', 'Outro', 'gestor')$$,
  '42501', null, 'B não insere perfil'
);
select throws_ok(
  $$delete from public.profiles where id = '00000000-0000-4000-a000-00000000000c'$$,
  '42501', null, 'B não apaga perfil'
);
select throws_ok(
  $$select public.admin_update_profile('00000000-0000-4000-a000-00000000000b', '00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'gestor', null)$$,
  '42501', null, 'B não chama RPC administrativa para se promover'
);
select throws_ok(
  $$insert into public.sectors (name, active) values ('Teste Setor Proibido', true)$$,
  '42501', null, 'B não cria setor'
);
update public.sectors set name = 'Teste Alterado por B' where id = '11111111-1111-4111-8111-111111111111';

-- C também fica restrito ao próprio perfil
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000c","role":"authenticated"}', true);
select results_eq(
  'select id from public.profiles',
  array['00000000-0000-4000-a000-00000000000c'::uuid], 'funcionário C lê somente o próprio perfil'
);

-- 5. D inativo não lê nada ----------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000d","role":"authenticated"}', true);
select is_empty('select 1 from public.profiles', 'D inativo não lê nem o próprio perfil');
select is_empty('select 1 from public.sectors', 'D inativo não lê setores');
select throws_ok(
  $$insert into public.sectors (name, active) values ('Teste Setor D', true)$$,
  '42501', null, 'D inativo não cria setor'
);

-- 6. anon sem acesso ----------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select throws_ok('select 1 from public.profiles', '42501', null, 'anon não lê profiles');
select throws_ok('select 1 from public.sectors', '42501', null, 'anon não lê sectors');
select throws_ok(
  $$select public.bootstrap_first_manager('00000000-0000-4000-a000-00000000000b', 'Intruso')$$,
  '42501', null, 'anon não executa bootstrap'
);
select throws_ok('select private.is_manager()', '42501', null, 'anon não executa helpers privados');

-- Verificações como owner ------------------------------------------------------
reset role;
select is(
  (select name from public.sectors where id = '11111111-1111-4111-8111-111111111111'),
  'Teste Setor Um', 'UPDATE de setor por funcionário não altera nada'
);

-- Desativação bloqueia imediatamente, mesmo com JWT antigo ---------------------
update public.profiles set active = false where id = '00000000-0000-4000-a000-00000000000c';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000c","role":"authenticated"}', true);
select is_empty('select 1 from public.profiles', 'C desativado perde acesso na hora (JWT antigo)');
select is_empty('select 1 from public.sectors', 'C desativado não lê setores');

-- Funcionário em setor inativo também perde acesso -----------------------------
reset role;
update public.profiles set active = false where id = '00000000-0000-4000-a000-00000000000b';
update public.sectors set active = false where id = '11111111-1111-4111-8111-111111111111';
-- ativa B direto no banco ignorando a regra não é possível: o guard barra
select throws_ok(
  $$update public.profiles set active = true where id = '00000000-0000-4000-a000-00000000000b'$$,
  'P0001', 'sector_inactive', 'funcionário não é reativado em setor inativo'
);

-- Gestor com troca de senha pendente não age como gestor -----------------------
update public.profiles set must_change_password = true where id = '00000000-0000-4000-a000-00000000000a';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}', true);
select results_eq(
  'select id from public.profiles',
  array['00000000-0000-4000-a000-00000000000a'::uuid], 'gestor com troca pendente lê só o próprio perfil'
);
select is_empty('select 1 from public.sectors', 'gestor com troca pendente não lê setores');
select throws_ok(
  $$insert into public.sectors (name, active) values ('Teste Setor Pendente', true)$$,
  '42501', null, 'gestor com troca pendente não cria setor'
);
reset role;

select * from finish();
rollback;
