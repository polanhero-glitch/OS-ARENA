-- Troca obrigatória de senha: a flag só é limpa quando o Auth confirma a
-- troca feita pelo próprio usuário; a senha temporária do gestor não a limpa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gestor.a@teste.local', 'x'),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'func.b@teste.local', 'x');

insert into public.sectors (id, name, active) values
  ('11111111-1111-4111-8111-111111111111', 'Teste Setor Um', true);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-a000-00000000000a', 'Gestor A', 'gestor', null, true, false),
  ('00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'funcionario', '11111111-1111-4111-8111-111111111111', true, true);

-- B com troca pendente lê o próprio perfil (para a tela de troca), mas não setores.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}', true);
select results_eq(
  'select must_change_password from public.profiles',
  array[true], 'B com troca pendente lê o próprio perfil e vê a obrigação'
);
select is_empty('select 1 from public.sectors', 'B com troca pendente não lê setores');
reset role;

-- B troca a senha (Auth atualiza encrypted_password) → liberado.
update auth.users set encrypted_password = 'y' where id = '00000000-0000-4000-a000-00000000000b';
select is(
  (select must_change_password from public.profiles where id = '00000000-0000-4000-a000-00000000000b'),
  false, 'troca de senha confirmada pelo Auth limpa a obrigação'
);

-- Gestor define senha temporária: marcador + flag; a troca no Auth não libera.
set local role service_role;
select lives_ok(
  $$select public.admin_begin_password_reset('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b')$$,
  'gestor inicia redefinição de senha'
);
reset role;
update auth.users set encrypted_password = 'temp' where id = '00000000-0000-4000-a000-00000000000b';
select is(
  (select must_change_password from public.profiles where id = '00000000-0000-4000-a000-00000000000b'),
  true, 'senha temporária definida pelo gestor mantém a obrigação'
);
select is(
  (select count(*)::int from private.pending_password_resets where user_id = '00000000-0000-4000-a000-00000000000b'),
  0, 'marcador de redefinição é consumido'
);

-- Depois, a troca feita pelo usuário libera.
update auth.users set encrypted_password = 'nova' where id = '00000000-0000-4000-a000-00000000000b';
select is(
  (select must_change_password from public.profiles where id = '00000000-0000-4000-a000-00000000000b'),
  false, 'troca posterior pelo usuário libera'
);

-- Marcador vencido não impede a liberação.
update public.profiles set must_change_password = true where id = '00000000-0000-4000-a000-00000000000b';
insert into private.pending_password_resets (user_id, expires_at)
values ('00000000-0000-4000-a000-00000000000b', now() - interval '1 minute');
update auth.users set encrypted_password = 'outra' where id = '00000000-0000-4000-a000-00000000000b';
select is(
  (select must_change_password from public.profiles where id = '00000000-0000-4000-a000-00000000000b'),
  false, 'marcador vencido é ignorado'
);

select * from finish();
rollback;
