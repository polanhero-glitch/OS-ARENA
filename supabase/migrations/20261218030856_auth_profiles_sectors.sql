-- OS ARENA — Etapa 3: setores, perfis, papéis, helpers de autorização e RLS.
-- Sem tabelas de OS nesta etapa. Erros de regra usam mensagens-chave estáveis
-- (ex.: 'sector_inactive') para a Edge Function traduzir sem expor detalhes.

-- ---------------------------------------------------------------------------
-- Schema privado (não exposto pela Data API)
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tipos e tabelas
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('gestor', 'funcionario');

create table public.sectors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sectors_name_trimmed check (name = btrim(name)),
  constraint sectors_name_length check (char_length(name) between 2 and 60)
);
create unique index sectors_name_unique_ci on public.sectors (lower(name));

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  full_name text not null,
  role public.app_role not null,
  sector_id uuid references public.sectors (id) on delete restrict,
  active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_trimmed check (full_name = btrim(full_name)),
  constraint profiles_full_name_length check (char_length(full_name) between 2 and 80),
  constraint profiles_staff_requires_sector check (role <> 'funcionario' or sector_id is not null)
);
create index profiles_sector_id_idx on public.profiles (sector_id);

-- Marcador de curta duração para redefinição de senha feita pelo gestor:
-- impede que o trigger de troca de senha limpe must_change_password nesse caso.
create table private.pending_password_resets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);
alter table private.pending_password_resets enable row level security;
revoke all on private.pending_password_resets from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Triggers de integridade
-- ---------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger sectors_set_updated_at
before update on public.sectors
for each row execute function private.set_updated_at();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

-- Funcionário ativo precisa de setor existente e ativo; último gestor ativo é protegido.
create function private.profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sector_active boolean;
  v_other_managers integer;
begin
  if tg_op in ('INSERT', 'UPDATE') and new.role = 'funcionario' and new.active then
    -- FOR SHARE conflita com a desativação concorrente do setor.
    select s.active into v_sector_active
    from public.sectors s
    where s.id = new.sector_id
    for share;

    if v_sector_active is null then
      raise exception 'sector_not_found';
    elsif not v_sector_active then
      raise exception 'sector_inactive';
    end if;
  end if;

  if tg_op in ('UPDATE', 'DELETE') and old.role = 'gestor' and old.active
     and (tg_op = 'DELETE' or new.role <> 'gestor' or not new.active) then
    perform pg_advisory_xact_lock(hashtext('os_arena.active_managers'));
    select count(*) into v_other_managers
    from public.profiles p
    where p.role = 'gestor' and p.active and p.id <> old.id;

    if v_other_managers = 0 then
      raise exception 'last_active_manager';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger profiles_guard
before insert or update or delete on public.profiles
for each row execute function private.profiles_guard();

-- Setor com funcionário ativo não pode ser desativado.
create function private.sectors_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.active and not new.active and exists (
    select 1 from public.profiles p
    where p.sector_id = old.id and p.role = 'funcionario' and p.active
  ) then
    raise exception 'sector_has_active_staff';
  end if;
  return new;
end;
$$;

create trigger sectors_guard
before update on public.sectors
for each row execute function private.sectors_guard();

-- Troca de senha confirmada pelo Auth libera o usuário; redefinição pelo gestor não.
create function private.handle_auth_password_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_reset boolean;
begin
  if new.encrypted_password is not distinct from old.encrypted_password then
    return new;
  end if;

  delete from private.pending_password_resets r
  where r.user_id = new.id and r.expires_at > now()
  returning true into v_admin_reset;

  -- Marcadores vencidos não valem.
  delete from private.pending_password_resets r where r.user_id = new.id;

  if not coalesce(v_admin_reset, false) then
    update public.profiles
    set must_change_password = false
    where id = new.id and must_change_password;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_password_changed
after update of encrypted_password on auth.users
for each row execute function private.handle_auth_password_change();

-- ---------------------------------------------------------------------------
-- Helpers de autorização (consultados pela RLS; sem recursão)
-- ---------------------------------------------------------------------------
-- Perfil próprio existe, está ativo e é válido (funcionário com setor ativo).
create function private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    left join public.sectors s on s.id = p.sector_id
    where p.id = (select auth.uid())
      and p.active
      and (p.role = 'gestor' or coalesce(s.active, false))
  );
$$;

-- Ativo, válido e já trocou a senha temporária.
create function private.can_use_app()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    left join public.sectors s on s.id = p.sector_id
    where p.id = (select auth.uid())
      and p.active
      and not p.must_change_password
      and (p.role = 'gestor' or coalesce(s.active, false))
  );
$$;

create function private.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'gestor'
      and p.active
      and not p.must_change_password
  );
$$;

-- Para a etapa de OS: funcionário ativo e liberado no setor informado.
create function private.in_sector(p_sector_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.sectors s on s.id = p.sector_id
    where p.id = (select auth.uid())
      and p.role = 'funcionario'
      and p.active
      and not p.must_change_password
      and s.active
      and p.sector_id = p_sector_id
  );
$$;

-- Usado pelas RPCs administrativas (chamadas só pela Edge Function).
create function private.assert_active_manager(p_actor uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_actor is null or not exists (
    select 1 from public.profiles p
    where p.id = p_actor
      and p.role = 'gestor'
      and p.active
      and not p.must_change_password
  ) then
    raise exception 'actor_not_active_manager';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPCs administrativas (somente service_role, via Edge Function admin-users)
-- ---------------------------------------------------------------------------
create function public.admin_create_profile(
  p_actor uuid,
  p_user_id uuid,
  p_full_name text,
  p_role public.app_role,
  p_sector_id uuid
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  perform private.assert_active_manager(p_actor);

  if exists (select 1 from public.profiles p where p.id = p_user_id) then
    raise exception 'profile_already_exists';
  end if;

  insert into public.profiles (id, full_name, role, sector_id, active, must_change_password)
  values (p_user_id, btrim(p_full_name), p_role, p_sector_id, true, true)
  returning * into v_profile;

  return v_profile;
end;
$$;

create function public.admin_update_profile(
  p_actor uuid,
  p_user_id uuid,
  p_full_name text,
  p_role public.app_role,
  p_sector_id uuid
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.profiles;
  v_profile public.profiles;
begin
  perform private.assert_active_manager(p_actor);

  select * into v_current from public.profiles p where p.id = p_user_id for update;
  if not found then
    raise exception 'profile_not_found';
  end if;

  if p_user_id = p_actor and p_role <> v_current.role then
    raise exception 'cannot_change_own_role';
  end if;

  update public.profiles
  set full_name = btrim(p_full_name),
      role = p_role,
      sector_id = p_sector_id
  where id = p_user_id
  returning * into v_profile;

  return v_profile;
end;
$$;

create function public.admin_set_active(
  p_actor uuid,
  p_user_id uuid,
  p_active boolean
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  perform private.assert_active_manager(p_actor);

  if p_user_id = p_actor and not p_active then
    raise exception 'cannot_deactivate_self';
  end if;

  update public.profiles
  set active = p_active
  where id = p_user_id
  returning * into v_profile;

  if not found then
    raise exception 'profile_not_found';
  end if;

  return v_profile;
end;
$$;

-- Antes de o gestor definir nova senha temporária no Auth.
create function public.admin_begin_password_reset(
  p_actor uuid,
  p_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active_manager(p_actor);

  if p_user_id = p_actor then
    raise exception 'cannot_reset_own_password';
  end if;

  update public.profiles set must_change_password = true where id = p_user_id;
  if not found then
    raise exception 'profile_not_found';
  end if;

  insert into private.pending_password_resets (user_id, expires_at)
  values (p_user_id, now() + interval '2 minutes')
  on conflict (user_id) do update set expires_at = excluded.expires_at;
end;
$$;

-- Se a troca no Auth falhar: remove o marcador (o usuário segue obrigado a trocar a senha).
create function public.admin_abort_password_reset(
  p_actor uuid,
  p_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active_manager(p_actor);
  delete from private.pending_password_resets where user_id = p_user_id;
end;
$$;

-- Bootstrap manual do primeiro gestor (script local; falha se já houver gestor).
create function public.bootstrap_first_manager(
  p_user_id uuid,
  p_full_name text
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  perform pg_advisory_xact_lock(hashtext('os_arena.active_managers'));

  if exists (select 1 from public.profiles p where p.role = 'gestor') then
    raise exception 'manager_already_exists';
  end if;

  insert into public.profiles (id, full_name, role, sector_id, active, must_change_password)
  values (p_user_id, btrim(p_full_name), 'gestor', null, true, true)
  returning * into v_profile;

  return v_profile;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privilégios de funções
-- ---------------------------------------------------------------------------
revoke all on all functions in schema private from public, anon, authenticated;

grant usage on schema private to authenticated;
grant execute on function
  private.is_active(),
  private.can_use_app(),
  private.is_manager(),
  private.in_sector(uuid)
to authenticated;

revoke all on function
  public.admin_create_profile(uuid, uuid, text, public.app_role, uuid),
  public.admin_update_profile(uuid, uuid, text, public.app_role, uuid),
  public.admin_set_active(uuid, uuid, boolean),
  public.admin_begin_password_reset(uuid, uuid),
  public.admin_abort_password_reset(uuid, uuid),
  public.bootstrap_first_manager(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.admin_create_profile(uuid, uuid, text, public.app_role, uuid),
  public.admin_update_profile(uuid, uuid, text, public.app_role, uuid),
  public.admin_set_active(uuid, uuid, boolean),
  public.admin_begin_password_reset(uuid, uuid),
  public.admin_abort_password_reset(uuid, uuid),
  public.bootstrap_first_manager(uuid, text)
to service_role;

-- ---------------------------------------------------------------------------
-- RLS e privilégios de tabelas
-- ---------------------------------------------------------------------------
alter table public.sectors enable row level security;
alter table public.profiles enable row level security;

revoke all on public.sectors, public.profiles from public, anon, authenticated;
grant select, insert, update, delete on public.sectors, public.profiles to service_role;

-- profiles: leitura do próprio perfil (se ativo e válido) ou por gestor liberado.
-- Sem INSERT/UPDATE/DELETE para authenticated: alterações só pelas RPCs administrativas.
grant select on public.profiles to authenticated;

create policy profiles_select_own_or_manager
on public.profiles for select
to authenticated
using (
  (id = (select auth.uid()) and (select private.is_active()))
  or (select private.is_manager())
);

-- sectors: gestor administra; demais usuários liberados leem só setores ativos.
grant select (id, name, active) on public.sectors to authenticated;
grant insert (name, active), update (name, active) on public.sectors to authenticated;

create policy sectors_select_manager_or_active
on public.sectors for select
to authenticated
using (
  (select private.is_manager())
  or (active and (select private.can_use_app()))
);

create policy sectors_insert_manager
on public.sectors for insert
to authenticated
with check ((select private.is_manager()));

create policy sectors_update_manager
on public.sectors for update
to authenticated
using ((select private.is_manager()))
with check ((select private.is_manager()));
