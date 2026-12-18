-- RPCs administrativas (executadas só pela Edge Function com service_role),
-- regras de provisionamento e proteção do último gestor.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

-- Fixtures ------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
select u.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email, 'x'
from (values
  ('00000000-0000-4000-a000-00000000000a'::uuid, 'gestor.a@teste.local'),
  ('00000000-0000-4000-a000-00000000000b'::uuid, 'func.b@teste.local'),
  ('00000000-0000-4000-a000-00000000000e'::uuid, 'gestor.e.inativo@teste.local'),
  ('00000000-0000-4000-a000-0000000000f1'::uuid, 'novo.1@teste.local'),
  ('00000000-0000-4000-a000-0000000000f2'::uuid, 'novo.2@teste.local'),
  ('00000000-0000-4000-a000-0000000000f3'::uuid, 'novo.3@teste.local'),
  ('00000000-0000-4000-a000-0000000000f4'::uuid, 'novo.4@teste.local')
) as u(id, email);

insert into public.sectors (id, name, active) values
  ('11111111-1111-4111-8111-111111111111', 'Teste Setor Um', true),
  ('33333333-3333-4333-8333-333333333333', 'Teste Setor Inativo', false);

insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('00000000-0000-4000-a000-00000000000a', 'Gestor A', 'gestor', null, true, false),
  ('00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'funcionario', '11111111-1111-4111-8111-111111111111', true, false),
  ('00000000-0000-4000-a000-00000000000e', 'Gestor E', 'gestor', null, false, false);

-- 10. Funções privilegiadas não executáveis por PUBLIC/anon/authenticated -------
select ok(
  not exists (
    select 1
    from pg_proc p
    cross join (values ('anon'), ('authenticated'), ('public')) as r(role_name)
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('admin_create_profile', 'admin_update_profile', 'admin_set_active',
                        'admin_begin_password_reset', 'admin_abort_password_reset', 'bootstrap_first_manager')
      and (
        (r.role_name = 'public' and exists (
          select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
          where a.grantee = 0 and a.privilege_type = 'EXECUTE'))
        or (r.role_name <> 'public' and has_function_privilege(r.role_name, p.oid, 'execute'))
      )
  ),
  'RPCs administrativas não são executáveis por PUBLIC, anon ou authenticated'
);
select ok(
  (select count(*) = 6 from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.proname in ('admin_create_profile', 'admin_update_profile', 'admin_set_active',
                       'admin_begin_password_reset', 'admin_abort_password_reset', 'bootstrap_first_manager')
     and has_function_privilege('service_role', p.oid, 'execute')),
  'service_role executa as 6 RPCs administrativas'
);
select ok(
  not has_function_privilege('authenticated', 'private.profiles_guard()', 'execute')
  and not has_function_privilege('authenticated', 'private.assert_active_manager(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'private.handle_auth_password_change()', 'execute'),
  'authenticated não executa funções internas do schema private'
);
select ok(
  (select bool_and(p.prosecdef and 'search_path=""' = any(p.proconfig))
   from pg_proc p
   where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace) and p.prosecdef),
  'funções SECURITY DEFINER fixam search_path vazio'
);

-- Operações como service_role ----------------------------------------------------
set local role service_role;

-- Criação válida
select is(
  (select row(p.role, p.sector_id, p.active, p.must_change_password, p.full_name)::text
   from public.admin_create_profile('00000000-0000-4000-a000-00000000000a',
     '00000000-0000-4000-a000-0000000000f1', '  Novo Um ', 'funcionario',
     '11111111-1111-4111-8111-111111111111') p),
  row('funcionario'::public.app_role, '11111111-1111-4111-8111-111111111111'::uuid, true, true, 'Novo Um')::text,
  'gestor ativo provisiona funcionário com troca de senha obrigatória'
);

-- 7. Provisionamento inválido
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f2', 'Novo Dois', 'funcionario', null)$$,
  'P0001', 'sector_not_found', 'funcionário sem setor é recusado'
);
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f2', 'Novo Dois', 'funcionario', '33333333-3333-4333-8333-333333333333')$$,
  'P0001', 'sector_inactive', 'funcionário em setor inativo é recusado'
);
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f2', 'Novo Dois', 'funcionario', '99999999-9999-4999-8999-999999999999')$$,
  'P0001', 'sector_not_found', 'funcionário em setor inexistente é recusado'
);
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f2', ' X ', 'gestor', null)$$,
  '23514', null, 'nome muito curto é recusado'
);

-- 8. Perfil duplicado
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'funcionario', '11111111-1111-4111-8111-111111111111')$$,
  'P0001', 'profile_already_exists', 'perfil duplicado é recusado'
);

-- Ator precisa ser gestor ativo e liberado
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000b', '00000000-0000-4000-a000-0000000000f2', 'Novo Dois', 'gestor', null)$$,
  'P0001', 'actor_not_active_manager', 'funcionário não provisiona (nem pela RPC)'
);
select throws_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000e', '00000000-0000-4000-a000-0000000000f2', 'Novo Dois', 'gestor', null)$$,
  'P0001', 'actor_not_active_manager', 'gestor inativo não provisiona'
);
select throws_ok(
  $$select public.admin_set_active(null, '00000000-0000-4000-a000-00000000000b', false)$$,
  'P0001', 'actor_not_active_manager', 'ator nulo é recusado'
);

-- 9. Sem autopromoção
select throws_ok(
  $$select public.admin_update_profile('00000000-0000-4000-a000-00000000000b', '00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'gestor', null)$$,
  'P0001', 'actor_not_active_manager', 'funcionário não se promove pela RPC'
);
select throws_ok(
  $$select public.admin_update_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000a', 'Gestor A', 'funcionario', '11111111-1111-4111-8111-111111111111')$$,
  'P0001', 'cannot_change_own_role', 'gestor não altera o próprio papel'
);
select lives_ok(
  $$select public.admin_update_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000a', 'Gestor A Silva', 'gestor', null)$$,
  'gestor altera o próprio nome'
);
select throws_ok(
  $$select public.admin_update_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f4', 'Ninguem', 'gestor', null)$$,
  'P0001', 'profile_not_found', 'atualizar perfil inexistente falha'
);
select throws_ok(
  $$select public.admin_update_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b', 'Funcionario B', 'funcionario', '33333333-3333-4333-8333-333333333333')$$,
  'P0001', 'sector_inactive', 'mover funcionário para setor inativo falha'
);

-- 11. Autodesativação e último gestor
select throws_ok(
  $$select public.admin_set_active('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000a', false)$$,
  'P0001', 'cannot_deactivate_self', 'gestor não desativa a si mesmo'
);
select is(
  (select active from public.admin_set_active('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b', false)),
  false, 'gestor desativa funcionário'
);
select is(
  (select active from public.admin_set_active('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b', true)),
  true, 'gestor reativa funcionário'
);
reset role;
select throws_ok(
  $$update public.profiles set active = false where id = '00000000-0000-4000-a000-00000000000a'$$,
  'P0001', 'last_active_manager', 'último gestor ativo não é desativado'
);
select throws_ok(
  $$update public.profiles set role = 'funcionario', sector_id = '11111111-1111-4111-8111-111111111111' where id = '00000000-0000-4000-a000-00000000000a'$$,
  'P0001', 'last_active_manager', 'último gestor ativo não é rebaixado'
);
select throws_ok(
  $$delete from public.profiles where id = '00000000-0000-4000-a000-00000000000a'$$,
  'P0001', 'last_active_manager', 'último gestor ativo não é apagado'
);

-- Com dois gestores, um pode desativar o outro
set local role service_role;
select lives_ok(
  $$select public.admin_create_profile('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f3', 'Gestor Tres', 'gestor', null)$$,
  'gestor provisiona segundo gestor'
);
select is(
  (select active from public.admin_set_active('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-0000000000f3', false)),
  false, 'com outro gestor ativo, desativação é permitida'
);

-- Setor com funcionário ativo não é desativado
reset role;
select throws_ok(
  $$update public.sectors set active = false where id = '11111111-1111-4111-8111-111111111111'$$,
  'P0001', 'sector_has_active_staff', 'setor com funcionário ativo não é desativado'
);

-- Redefinição de senha
set local role service_role;
select throws_ok(
  $$select public.admin_begin_password_reset('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000a')$$,
  'P0001', 'cannot_reset_own_password', 'gestor não redefine a própria senha pela RPC'
);

-- Bootstrap só funciona sem gestor
select throws_ok(
  $$select public.bootstrap_first_manager('00000000-0000-4000-a000-0000000000f4', 'Outro Gestor')$$,
  'P0001', 'manager_already_exists', 'bootstrap recusado quando já existe gestor'
);
reset role;

select * from finish();
rollback;
