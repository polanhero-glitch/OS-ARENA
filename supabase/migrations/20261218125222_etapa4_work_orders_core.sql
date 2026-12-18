-- OS ARENA — Etapa 4: núcleo administrativo das OS.
-- Categorias, locais, OS, eventos e contador anual de códigos.
-- Reutiliza os helpers da Etapa 3 (private.is_manager, private.in_sector,
-- private.can_use_app, private.set_updated_at). Sem tabelas da Etapa 5.
-- Erros de regra usam mensagens-chave estáveis para o frontend traduzir.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.wo_status as enum ('aberta', 'em_andamento', 'pausada', 'concluida', 'cancelada');
create type public.wo_priority as enum ('baixa', 'normal', 'alta', 'urgente');
create type public.wo_event_type as enum (
  'criada', 'iniciada', 'pausada', 'retomada', 'concluida', 'cancelada', 'reaberta', 'setor_alterado'
);

-- ---------------------------------------------------------------------------
-- Cadastros: categorias e locais (mesmo padrão de public.sectors)
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_trimmed check (name = btrim(name)),
  constraint categories_name_length check (char_length(name) between 2 and 60)
);
create unique index categories_name_unique_ci on public.categories (lower(name));

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint locations_name_trimmed check (name = btrim(name)),
  constraint locations_name_length check (char_length(name) between 2 and 60)
);
create unique index locations_name_unique_ci on public.locations (lower(name));

create trigger categories_set_updated_at
before update on public.categories
for each row execute function private.set_updated_at();

create trigger locations_set_updated_at
before update on public.locations
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Contador anual (privado: sem acesso pela Data API nem por authenticated)
-- ---------------------------------------------------------------------------
create table private.work_order_counters (
  year integer primary key,
  last_value integer not null,
  constraint work_order_counters_year_range check (year between 2000 and 9999),
  constraint work_order_counters_positive check (last_value > 0)
);
alter table private.work_order_counters enable row level security;
revoke all on private.work_order_counters from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Ordens de serviço (somente colunas do núcleo administrativo)
-- ---------------------------------------------------------------------------
create table public.work_orders (
  id uuid primary key,
  code text not null,
  title text not null,
  description text not null,
  category_id uuid not null references public.categories (id) on delete restrict,
  sector_id uuid not null references public.sectors (id) on delete restrict,
  location_id uuid not null references public.locations (id) on delete restrict,
  location_detail text,
  priority public.wo_priority not null default 'normal',
  status public.wo_status not null default 'aberta',
  requires_safety boolean not null default false,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancel_reason text,
  canceled_by uuid references public.profiles (id) on delete restrict,
  canceled_at timestamptz,
  version integer not null default 1,
  constraint work_orders_code_unique unique (code),
  constraint work_orders_code_format check (code ~ '^OS-[0-9]{4}-[0-9]{4,}$'),
  constraint work_orders_title_trimmed check (title = btrim(title)),
  constraint work_orders_title_length check (char_length(title) between 5 and 120),
  constraint work_orders_description_trimmed check (description = btrim(description)),
  constraint work_orders_description_length check (char_length(description) between 10 and 4000),
  constraint work_orders_location_detail check (
    location_detail is null
    or (location_detail = btrim(location_detail) and char_length(location_detail) between 1 and 120)
  ),
  constraint work_orders_cancel_reason_length check (
    cancel_reason is null
    or (cancel_reason = btrim(cancel_reason) and char_length(cancel_reason) between 3 and 500)
  ),
  constraint work_orders_cancel_state check (
    (status = 'cancelada' and cancel_reason is not null and canceled_by is not null and canceled_at is not null)
    or (status <> 'cancelada' and cancel_reason is null and canceled_by is null and canceled_at is null)
  ),
  constraint work_orders_version_positive check (version > 0)
);

create index work_orders_sector_status_idx on public.work_orders (sector_id, status);
create index work_orders_status_priority_created_idx on public.work_orders (status, priority, created_at desc);
create index work_orders_created_at_idx on public.work_orders (created_at desc);
create index work_orders_category_id_idx on public.work_orders (category_id);
create index work_orders_location_id_idx on public.work_orders (location_id);
create index work_orders_created_by_idx on public.work_orders (created_by);
create index work_orders_canceled_by_idx on public.work_orders (canceled_by);

-- ---------------------------------------------------------------------------
-- Eventos (inseridos só por trigger; imutáveis)
-- ---------------------------------------------------------------------------
create table public.work_order_events (
  id bigint generated always as identity primary key,
  work_order_id uuid not null references public.work_orders (id) on delete restrict,
  type public.wo_event_type not null,
  actor_id uuid not null references public.profiles (id) on delete restrict,
  note text,
  created_at timestamptz not null default now(),
  constraint work_order_events_note_length check (note is null or char_length(note) between 1 and 500)
);
create index work_order_events_wo_created_idx on public.work_order_events (work_order_id, created_at);
create index work_order_events_actor_id_idx on public.work_order_events (actor_id);
create index work_order_events_type_created_idx on public.work_order_events (type, created_at);

-- ---------------------------------------------------------------------------
-- Geração do código (determinística em relação ao instante informado)
-- ---------------------------------------------------------------------------
-- Ano de referência no fuso de operação (America/Sao_Paulo).
create function private.wo_code_year(p_at timestamptz)
returns integer
language sql
stable
set search_path = ''
as $$
  select extract(year from (p_at at time zone 'America/Sao_Paulo'))::integer;
$$;

-- Formato OS-AAAA-NNNN; passa de 9999 sem truncar (lpad truncaria).
create function private.wo_format_code(p_year integer, p_value integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'OS-' || p_year::text || '-'
    || case when p_value >= 10000 then p_value::text else lpad(p_value::text, 4, '0') end;
$$;

-- Incremento atômico: o upsert trava a linha do ano até o fim da transação.
create function private.next_wo_code(p_at timestamptz)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_year integer := private.wo_code_year(p_at);
  v_value integer;
begin
  insert into private.work_order_counters as c (year, last_value)
  values (v_year, 1)
  on conflict (year) do update set last_value = c.last_value + 1
  returning c.last_value into v_value;

  return private.wo_format_code(v_year, v_value);
end;
$$;

-- Item de cadastro precisa existir e estar ativo (FOR SHARE bloqueia desativação concorrente).
create function private.assert_catalog_active(p_kind text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active boolean;
begin
  if p_kind = 'sector' then
    select s.active into v_active from public.sectors s where s.id = p_id for share;
  elsif p_kind = 'category' then
    select c.active into v_active from public.categories c where c.id = p_id for share;
  elsif p_kind = 'location' then
    select l.active into v_active from public.locations l where l.id = p_id for share;
  else
    raise exception 'invalid_catalog_kind';
  end if;

  if v_active is null then
    raise exception '%_not_found', p_kind;
  elsif not v_active then
    raise exception '%_inactive', p_kind;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers de integridade das OS
-- ---------------------------------------------------------------------------
-- INSERT: servidor define código, autor, datas, status inicial, versão e cancelamento.
create function private.work_orders_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_manager() then
    raise exception 'actor_not_active_manager';
  end if;

  perform private.assert_catalog_active('sector', new.sector_id);
  perform private.assert_catalog_active('category', new.category_id);
  perform private.assert_catalog_active('location', new.location_id);

  new.created_by := auth.uid();
  new.created_at := now();
  new.updated_at := new.created_at;
  new.status := 'aberta';
  new.version := 1;
  new.cancel_reason := null;
  new.canceled_by := null;
  new.canceled_at := null;
  new.code := private.next_wo_code(new.created_at);
  return new;
end;
$$;

create trigger work_orders_before_insert
before insert on public.work_orders
for each row execute function private.work_orders_before_insert();

-- UPDATE: único ponto que incrementa version; valida ator, colunas e transição.
create function private.work_orders_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_manager() then
    raise exception 'actor_not_active_manager';
  end if;

  if new.id is distinct from old.id
     or new.code is distinct from old.code
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'immutable_column';
  end if;

  if old.status in ('concluida', 'cancelada') then
    raise exception 'work_order_final';
  end if;

  if new.status is distinct from old.status then
    -- Etapa 4: a única transição permitida é o cancelamento.
    if new.status <> 'cancelada' then
      raise exception 'invalid_transition';
    end if;
    if new.cancel_reason is null or char_length(btrim(new.cancel_reason)) < 3 then
      raise exception 'cancel_reason_required';
    end if;
    new.cancel_reason := btrim(new.cancel_reason);
    new.canceled_by := auth.uid();
    new.canceled_at := now();
  else
    new.cancel_reason := old.cancel_reason;
    new.canceled_by := old.canceled_by;
    new.canceled_at := old.canceled_at;
  end if;

  if new.sector_id is distinct from old.sector_id then
    perform private.assert_catalog_active('sector', new.sector_id);
  end if;
  if new.category_id is distinct from old.category_id then
    perform private.assert_catalog_active('category', new.category_id);
  end if;
  if new.location_id is distinct from old.location_id then
    perform private.assert_catalog_active('location', new.location_id);
  end if;

  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;

create trigger work_orders_before_update
before update on public.work_orders
for each row execute function private.work_orders_before_update();

-- Eventos na mesma transação da alteração.
create function private.work_orders_log_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_from text;
  v_to text;
begin
  if tg_op = 'INSERT' then
    insert into public.work_order_events (work_order_id, type, actor_id)
    values (new.id, 'criada', v_actor);
    return null;
  end if;

  if new.sector_id is distinct from old.sector_id then
    select s.name into v_from from public.sectors s where s.id = old.sector_id;
    select s.name into v_to from public.sectors s where s.id = new.sector_id;
    insert into public.work_order_events (work_order_id, type, actor_id, note)
    values (new.id, 'setor_alterado', v_actor, left(coalesce(v_from, '—') || ' → ' || coalesce(v_to, '—'), 500));
  end if;

  if new.status is distinct from old.status and new.status = 'cancelada' then
    insert into public.work_order_events (work_order_id, type, actor_id, note)
    values (new.id, 'cancelada', v_actor, new.cancel_reason);
  end if;

  return null;
end;
$$;

create trigger work_orders_log_events
after insert or update on public.work_orders
for each row execute function private.work_orders_log_events();

-- Sem DELETE de OS, eventos e contadores; eventos também não mudam.
create function private.reject_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '%_immutable', tg_table_name;
end;
$$;

create trigger work_orders_no_delete
before delete on public.work_orders
for each row execute function private.reject_change();

create trigger work_order_events_immutable
before update or delete on public.work_order_events
for each row execute function private.reject_change();

create trigger work_order_counters_no_delete
before delete on private.work_order_counters
for each row execute function private.reject_change();

-- ---------------------------------------------------------------------------
-- Implementações privilegiadas (schema privado, não expostas pela Data API)
-- ---------------------------------------------------------------------------
create function private.wo_create(
  p_id uuid,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text,
  p_priority public.wo_priority,
  p_requires_safety boolean
)
returns table (id uuid, code text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_existing public.work_orders;
begin
  if not private.is_manager() then
    raise exception 'actor_not_active_manager';
  end if;
  if p_id is null then
    raise exception 'id_required';
  end if;

  -- Reenvio do mesmo envio (idempotência pelo UUID gerado no cliente).
  select * into v_existing from public.work_orders w where w.id = p_id;
  if found then
    if v_existing.created_by <> v_actor then
      raise exception 'id_conflict';
    end if;
    return query select v_existing.id, v_existing.code, v_existing.version;
    return;
  end if;

  insert into public.work_orders (
    id, title, description, category_id, sector_id, location_id,
    location_detail, priority, requires_safety, code, created_by
  )
  values (
    p_id, btrim(p_title), btrim(p_description), p_category_id, p_sector_id, p_location_id,
    nullif(btrim(p_location_detail), ''), coalesce(p_priority, 'normal'), coalesce(p_requires_safety, false),
    -- Placeholders: substituídos pelo trigger BEFORE INSERT.
    'OS-0000-0000', v_actor
  )
  on conflict on constraint work_orders_pkey do nothing;

  select * into v_existing from public.work_orders w where w.id = p_id;
  if v_existing.created_by <> v_actor then
    raise exception 'id_conflict';
  end if;
  return query select v_existing.id, v_existing.code, v_existing.version;
end;
$$;

-- Diagnóstico quando o UPDATE condicionado não afeta linha alguma.
create function private.wo_raise_update_failure(p_id uuid, p_expected_version integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.work_orders;
begin
  select * into v_row from public.work_orders w where w.id = p_id;
  if not found then
    raise exception 'work_order_not_found';
  elsif v_row.status in ('concluida', 'cancelada') then
    raise exception 'work_order_final';
  elsif v_row.version <> p_expected_version then
    raise exception 'version_conflict';
  end if;
  raise exception 'update_failed';
end;
$$;

create function private.wo_update(
  p_id uuid,
  p_expected_version integer,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text,
  p_priority public.wo_priority,
  p_requires_safety boolean
)
returns table (id uuid, code text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.work_orders;
begin
  if not private.is_manager() then
    raise exception 'actor_not_active_manager';
  end if;

  update public.work_orders w
  set title = btrim(p_title),
      description = btrim(p_description),
      category_id = p_category_id,
      sector_id = p_sector_id,
      location_id = p_location_id,
      location_detail = nullif(btrim(p_location_detail), ''),
      priority = p_priority,
      requires_safety = coalesce(p_requires_safety, false)
  where w.id = p_id
    and w.version = p_expected_version
    and w.status not in ('concluida', 'cancelada')
  returning * into v_row;

  if not found then
    perform private.wo_raise_update_failure(p_id, p_expected_version);
  end if;
  return query select v_row.id, v_row.code, v_row.version;
end;
$$;

create function private.wo_cancel(p_id uuid, p_expected_version integer, p_reason text)
returns table (id uuid, code text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.work_orders;
begin
  if not private.is_manager() then
    raise exception 'actor_not_active_manager';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'cancel_reason_required';
  end if;

  update public.work_orders w
  set status = 'cancelada',
      cancel_reason = btrim(p_reason)
  where w.id = p_id
    and w.version = p_expected_version
    and w.status in ('aberta', 'em_andamento', 'pausada')
  returning * into v_row;

  if not found then
    perform private.wo_raise_update_failure(p_id, p_expected_version);
  end if;
  return query select v_row.id, v_row.code, v_row.version;
end;
$$;

-- Projeção mínima de nomes (autor e atores) para quem pode ver a OS.
-- Funcionário continua sem SELECT geral em profiles.
create function private.wo_actor_names(p_work_order_id uuid)
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  with wo as (
    select w.id, w.created_by, w.canceled_by
    from public.work_orders w
    where w.id = p_work_order_id
      and (private.is_manager() or private.in_sector(w.sector_id))
  ),
  actors as (
    select wo.created_by as actor_id from wo
    union
    select wo.canceled_by from wo where wo.canceled_by is not null
    union
    select e.actor_id from public.work_order_events e join wo on wo.id = e.work_order_id
  )
  select p.id, p.full_name
  from public.profiles p
  join actors a on a.actor_id = p.id;
$$;

-- ---------------------------------------------------------------------------
-- RPCs públicas (SECURITY INVOKER) — finas, delegam ao schema privado
-- ---------------------------------------------------------------------------
create function public.wo_create(
  p_id uuid,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text default null,
  p_priority public.wo_priority default 'normal',
  p_requires_safety boolean default false
)
returns table (id uuid, code text, version integer)
language sql
volatile
security invoker
set search_path = ''
as $$
  select * from private.wo_create(
    p_id, p_title, p_description, p_category_id, p_sector_id, p_location_id,
    p_location_detail, p_priority, p_requires_safety
  );
$$;

create function public.wo_update(
  p_id uuid,
  p_expected_version integer,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text,
  p_priority public.wo_priority,
  p_requires_safety boolean
)
returns table (id uuid, code text, version integer)
language sql
volatile
security invoker
set search_path = ''
as $$
  select * from private.wo_update(
    p_id, p_expected_version, p_title, p_description, p_category_id, p_sector_id,
    p_location_id, p_location_detail, p_priority, p_requires_safety
  );
$$;

create function public.wo_cancel(p_id uuid, p_expected_version integer, p_reason text)
returns table (id uuid, code text, version integer)
language sql
volatile
security invoker
set search_path = ''
as $$
  select * from private.wo_cancel(p_id, p_expected_version, p_reason);
$$;

create function public.wo_actor_names(p_work_order_id uuid)
returns table (id uuid, full_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.wo_actor_names(p_work_order_id);
$$;

-- ---------------------------------------------------------------------------
-- Privilégios de funções
-- ---------------------------------------------------------------------------
revoke all on function
  private.wo_code_year(timestamptz),
  private.wo_format_code(integer, integer),
  private.next_wo_code(timestamptz),
  private.assert_catalog_active(text, uuid),
  private.work_orders_before_insert(),
  private.work_orders_before_update(),
  private.work_orders_log_events(),
  private.reject_change(),
  private.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  private.wo_raise_update_failure(uuid, integer),
  private.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  private.wo_cancel(uuid, integer, text),
  private.wo_actor_names(uuid)
from public, anon, authenticated;

revoke all on function
  public.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  public.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  public.wo_cancel(uuid, integer, text),
  public.wo_actor_names(uuid)
from public, anon;

-- As RPCs públicas são invoker: o papel authenticated precisa executar a
-- implementação privada, que confere o ator por dentro. O schema private
-- não é exposto pela Data API, então o único caminho é a RPC pública.
grant execute on function
  private.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  private.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  private.wo_cancel(uuid, integer, text),
  private.wo_actor_names(uuid)
to authenticated;

grant execute on function
  public.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  public.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean),
  public.wo_cancel(uuid, integer, text),
  public.wo_actor_names(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- RLS e privilégios de tabelas
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.locations enable row level security;
alter table public.work_orders enable row level security;
alter table public.work_order_events enable row level security;

revoke all on public.categories, public.locations, public.work_orders, public.work_order_events
from public, anon, authenticated, service_role;

grant select, insert, update, delete on public.categories, public.locations to service_role;
-- Sem DELETE nem DML direto de eventos, mesmo para service_role.
grant select, insert, update on public.work_orders to service_role;
grant select on public.work_order_events to service_role;

-- categorias e locais: gestor administra; usuários liberados leem só os ativos.
grant select (id, name, active) on public.categories, public.locations to authenticated;
grant insert (name, active), update (name, active) on public.categories, public.locations to authenticated;

create policy categories_select_manager_or_active
on public.categories for select
to authenticated
using (
  (select private.is_manager())
  or (active and (select private.can_use_app()))
);

create policy categories_insert_manager
on public.categories for insert
to authenticated
with check ((select private.is_manager()));

create policy categories_update_manager
on public.categories for update
to authenticated
using ((select private.is_manager()))
with check ((select private.is_manager()));

create policy locations_select_manager_or_active
on public.locations for select
to authenticated
using (
  (select private.is_manager())
  or (active and (select private.can_use_app()))
);

create policy locations_insert_manager
on public.locations for insert
to authenticated
with check ((select private.is_manager()));

create policy locations_update_manager
on public.locations for update
to authenticated
using ((select private.is_manager()))
with check ((select private.is_manager()));

-- OS: leitura por gestor liberado (todos os setores) ou funcionário do setor.
-- Escrita só pelas RPCs (sem INSERT/UPDATE/DELETE direto para authenticated).
grant select on public.work_orders to authenticated;

create policy work_orders_select_manager_or_sector
on public.work_orders for select
to authenticated
using (
  (select private.is_manager())
  or private.in_sector(sector_id)
);

-- Eventos: visíveis se a OS for visível (a RLS da OS se aplica na subconsulta).
grant select on public.work_order_events to authenticated;

create policy work_order_events_select_visible_wo
on public.work_order_events for select
to authenticated
using (
  exists (select 1 from public.work_orders w where w.id = work_order_id)
);
