-- Etapa 5: execução, participantes, materiais, fotos, relatórios de conclusão e históricos.
-- Regras: autorização no banco (helpers da Etapa 3/4), versão incrementada só pelo
-- trigger BEFORE UPDATE, eventos só pelo trigger AFTER, sem DELETE físico de histórico.
-- P-09 (checklist de segurança) pendente: OS com requires_safety = true não pode ser
-- concluída até a decisão ser aprovada e implementada (bloqueio na RPC e no trigger).

-- ---------------------------------------------------------------------------
-- Colunas do ciclo operacional atual em work_orders
-- ---------------------------------------------------------------------------
alter table public.work_orders
  add column diagnosis text,
  add column observations text,
  add column pause_reason text,
  add column reopen_reason text,
  add column reopened_by uuid references public.profiles (id) on delete restrict,
  add column reopened_at timestamptz,
  -- Número de ciclos concluídos; o ciclo atual de conclusão é work_order_completions.cycle = completion_count.
  add column completion_count integer not null default 0,
  add constraint work_orders_diagnosis_length check (
    diagnosis is null or (diagnosis = btrim(diagnosis) and char_length(diagnosis) between 1 and 4000)
  ),
  add constraint work_orders_observations_length check (
    observations is null or (observations = btrim(observations) and char_length(observations) between 1 and 4000)
  ),
  add constraint work_orders_pause_reason check (
    pause_reason is null
    or (status = 'pausada' and pause_reason = btrim(pause_reason) and char_length(pause_reason) between 1 and 500)
  ),
  add constraint work_orders_reopen_state check (
    (reopen_reason is null and reopened_by is null and reopened_at is null)
    or (reopen_reason = btrim(reopen_reason) and char_length(reopen_reason) between 3 and 500
        and reopened_by is not null and reopened_at is not null)
  ),
  add constraint work_orders_completion_count check (
    completion_count >= 0 and (status <> 'concluida' or completion_count > 0)
  );

create index work_orders_reopened_by_idx on public.work_orders (reopened_by);

-- ---------------------------------------------------------------------------
-- Relatórios de conclusão: append-only, um por ciclo (fonte de verdade da conclusão)
-- ---------------------------------------------------------------------------
create table public.work_order_completions (
  id bigint generated always as identity primary key,
  work_order_id uuid not null references public.work_orders (id) on delete restrict,
  cycle integer not null,
  summary text not null,
  completed_by uuid not null references public.profiles (id) on delete restrict,
  completed_at timestamptz not null default now(),
  constraint work_order_completions_cycle_unique unique (work_order_id, cycle),
  constraint work_order_completions_cycle_positive check (cycle > 0),
  constraint work_order_completions_summary check (
    summary = btrim(summary) and char_length(summary) between 10 and 4000
  )
);
create index work_order_completions_completed_by_idx on public.work_order_completions (completed_by);
create index work_order_completions_completed_at_idx on public.work_order_completions (completed_at);

-- ---------------------------------------------------------------------------
-- Participantes: históricos, sem remoção
-- ---------------------------------------------------------------------------
create table public.work_order_participants (
  work_order_id uuid not null references public.work_orders (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete restrict,
  origin text not null,
  added_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (work_order_id, user_id),
  constraint work_order_participants_origin check (origin in ('acao', 'manual'))
);
create index work_order_participants_user_idx on public.work_order_participants (user_id, created_at desc);
create index work_order_participants_added_by_idx on public.work_order_participants (added_by);

-- ---------------------------------------------------------------------------
-- Materiais: registro informativo (sem estoque/saldo)
-- ---------------------------------------------------------------------------
create table public.work_order_materials (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders (id) on delete restrict,
  description text not null,
  unit text not null,
  quantity numeric(12, 3) not null,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint work_order_materials_description check (
    description = btrim(description) and char_length(description) between 2 and 200
  ),
  constraint work_order_materials_unit check (unit = btrim(unit) and char_length(unit) between 1 and 20),
  constraint work_order_materials_quantity check (quantity > 0 and quantity <= 999999)
);
create index work_order_materials_wo_idx on public.work_order_materials (work_order_id, created_at);
create index work_order_materials_created_by_idx on public.work_order_materials (created_by);

-- ---------------------------------------------------------------------------
-- Fotos: metadado com reserva pending → ready → removed
-- ---------------------------------------------------------------------------
create table public.work_order_photos (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders (id) on delete restrict,
  storage_path text not null,
  mime_type text not null,
  size_bytes integer not null,
  status text not null default 'pending',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  removed_by uuid references public.profiles (id) on delete restrict,
  removed_at timestamptz,
  constraint work_order_photos_path_unique unique (storage_path),
  constraint work_order_photos_path_format check (
    storage_path = work_order_id::text || '/' || id::text || '.'
      || case mime_type when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end
  ),
  constraint work_order_photos_mime check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  constraint work_order_photos_size check (size_bytes between 1 and 5242880),
  constraint work_order_photos_status check (status in ('pending', 'ready', 'removed')),
  constraint work_order_photos_state check (
    (status = 'pending' and confirmed_at is null and removed_at is null and removed_by is null)
    or (status = 'ready' and confirmed_at is not null and removed_at is null and removed_by is null)
    or (status = 'removed' and removed_at is not null)
  )
);
create index work_order_photos_wo_status_idx on public.work_order_photos (work_order_id, status);
create index work_order_photos_created_by_idx on public.work_order_photos (created_by);
create index work_order_photos_removed_by_idx on public.work_order_photos (removed_by);

-- Sem DELETE físico; relatórios, participantes e materiais também não mudam.
create trigger work_order_completions_immutable
before update or delete on public.work_order_completions
for each row execute function private.reject_change();

create trigger work_order_participants_immutable
before update or delete on public.work_order_participants
for each row execute function private.reject_change();

create trigger work_order_materials_immutable
before update or delete on public.work_order_materials
for each row execute function private.reject_change();

create trigger work_order_photos_no_delete
before delete on public.work_order_photos
for each row execute function private.reject_change();

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
-- Data civil em America/Sao_Paulo.
create function private.sp_date(p_ts timestamptz)
returns date
language sql
immutable
set search_path = ''
as $$
  select (p_ts at time zone 'America/Sao_Paulo')::date;
$$;

-- Janela de validade de uma reserva de foto.
create function private.photo_reservation_ttl()
returns interval
language sql
immutable
set search_path = ''
as $$
  select interval '30 minutes';
$$;

-- Trava a OS e confirma que o ator pode vê-la; sem vazar existência para outro setor.
create function private.wo_lock(p_id uuid)
returns public.work_orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.work_orders;
begin
  select * into v_row from public.work_orders w where w.id = p_id for update;
  if not found or not (private.is_manager() or private.in_sector(v_row.sector_id)) then
    raise exception 'work_order_not_found';
  end if;
  return v_row;
end;
$$;

-- Participação automática do ator (ação operacional), na mesma transação.
create function private.wo_touch_participant(p_work_order_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.work_order_participants (work_order_id, user_id, origin, added_by)
  values (p_work_order_id, auth.uid(), 'acao', auth.uid())
  on conflict on constraint work_order_participants_pkey do nothing;
$$;

-- ---------------------------------------------------------------------------
-- Trigger BEFORE UPDATE substituído: ator, colunas e matriz de transições
-- ---------------------------------------------------------------------------
create or replace function private.work_orders_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_manager boolean := private.is_manager();
  v_staff boolean := false;
  v_pause text := new.pause_reason;
  v_reopen text := new.reopen_reason;
  v_cancel text := new.cancel_reason;
  v_status_changed boolean := new.status is distinct from old.status;
begin
  if not v_manager then
    v_staff := private.in_sector(old.sector_id);
  end if;
  if not v_manager and not v_staff then
    raise exception 'actor_not_allowed';
  end if;

  if new.id is distinct from old.id
     or new.code is distinct from old.code
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'immutable_column';
  end if;

  if old.status = 'cancelada' or (old.status = 'concluida' and new.status is distinct from 'em_andamento') then
    raise exception 'work_order_final';
  end if;

  -- Campos administrativos: somente gestor.
  if not v_manager and (
    new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.category_id is distinct from old.category_id
    or new.sector_id is distinct from old.sector_id
    or new.location_id is distinct from old.location_id
    or new.location_detail is distinct from old.location_detail
    or new.priority is distinct from old.priority
    or new.requires_safety is distinct from old.requires_safety
  ) then
    raise exception 'actor_not_active_manager';
  end if;

  -- Dados de execução: só com a OS em andamento/pausada e sem mudança de status.
  if (new.diagnosis is distinct from old.diagnosis or new.observations is distinct from old.observations)
     and (v_status_changed or old.status not in ('em_andamento', 'pausada')) then
    raise exception 'execution_not_editable';
  end if;

  -- Colunas controladas pelo servidor.
  new.cancel_reason := old.cancel_reason;
  new.canceled_by := old.canceled_by;
  new.canceled_at := old.canceled_at;
  new.pause_reason := old.pause_reason;
  new.reopen_reason := old.reopen_reason;
  new.reopened_by := old.reopened_by;
  new.reopened_at := old.reopened_at;
  new.completion_count := old.completion_count;

  if v_status_changed then
    if old.status = 'aberta' and new.status = 'em_andamento' then
      null; -- iniciar
    elsif old.status = 'em_andamento' and new.status = 'pausada' then
      new.pause_reason := nullif(btrim(v_pause), '');
    elsif old.status = 'pausada' and new.status = 'em_andamento' then
      new.pause_reason := null; -- retomar
    elsif old.status = 'em_andamento' and new.status = 'concluida' then
      -- P-09 pendente: sem registro de segurança aprovado não há conclusão possível.
      if new.requires_safety then
        raise exception 'safety_checklist_pending';
      end if;
      if not exists (
        select 1 from public.work_order_completions c
        where c.work_order_id = old.id and c.cycle = old.completion_count + 1
      ) then
        raise exception 'completion_report_required';
      end if;
      new.completion_count := old.completion_count + 1;
    elsif old.status = 'concluida' and new.status = 'em_andamento' then
      if not v_manager then
        raise exception 'actor_not_active_manager';
      end if;
      if v_reopen is null or char_length(btrim(v_reopen)) < 3 then
        raise exception 'reopen_reason_required';
      end if;
      new.reopen_reason := btrim(v_reopen);
      new.reopened_by := auth.uid();
      new.reopened_at := now();
    elsif old.status in ('aberta', 'em_andamento', 'pausada') and new.status = 'cancelada' then
      if not v_manager then
        raise exception 'actor_not_active_manager';
      end if;
      if v_cancel is null or char_length(btrim(v_cancel)) < 3 then
        raise exception 'cancel_reason_required';
      end if;
      new.cancel_reason := btrim(v_cancel);
      new.canceled_by := auth.uid();
      new.canceled_at := now();
      new.pause_reason := null;
    else
      raise exception 'invalid_transition';
    end if;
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

-- ---------------------------------------------------------------------------
-- Trigger AFTER substituído: eventos de todas as transições
-- ---------------------------------------------------------------------------
create or replace function private.work_orders_log_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_from text;
  v_to text;
  v_type public.wo_event_type;
  v_note text;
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

  if new.status is distinct from old.status then
    if old.status = 'aberta' and new.status = 'em_andamento' then
      v_type := 'iniciada';
    elsif new.status = 'pausada' then
      v_type := 'pausada';
      v_note := new.pause_reason;
    elsif old.status = 'pausada' and new.status = 'em_andamento' then
      v_type := 'retomada';
    elsif new.status = 'concluida' then
      v_type := 'concluida';
    elsif old.status = 'concluida' and new.status = 'em_andamento' then
      v_type := 'reaberta';
      v_note := new.reopen_reason;
    elsif new.status = 'cancelada' then
      v_type := 'cancelada';
      v_note := new.cancel_reason;
    end if;
    insert into public.work_order_events (work_order_id, type, actor_id, note)
    values (new.id, v_type, v_actor, v_note);
  end if;

  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Transições (iniciar, pausar, retomar, concluir, reabrir)
-- ---------------------------------------------------------------------------
create function private.wo_transition(
  p_id uuid,
  p_expected_version integer,
  p_action text,
  p_text text
)
returns table (id uuid, code text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wo public.work_orders;
  v_text text := nullif(btrim(p_text), '');
begin
  v_wo := private.wo_lock(p_id);

  if p_action = 'reopen' and not private.is_manager() then
    raise exception 'actor_not_active_manager';
  end if;
  if v_wo.status = 'cancelada' or (v_wo.status = 'concluida' and p_action <> 'reopen') then
    raise exception 'work_order_final';
  end if;
  if p_expected_version is null or v_wo.version <> p_expected_version then
    raise exception 'version_conflict';
  end if;

  if p_action = 'start' then
    if v_wo.status <> 'aberta' then raise exception 'invalid_transition'; end if;
    update public.work_orders w set status = 'em_andamento' where w.id = p_id returning * into v_wo;
    perform private.wo_touch_participant(p_id);

  elsif p_action = 'pause' then
    if v_wo.status <> 'em_andamento' then raise exception 'invalid_transition'; end if;
    if char_length(v_text) > 500 then raise exception 'pause_reason_too_long'; end if;
    update public.work_orders w set status = 'pausada', pause_reason = v_text where w.id = p_id returning * into v_wo;
    perform private.wo_touch_participant(p_id);

  elsif p_action = 'resume' then
    if v_wo.status <> 'pausada' then raise exception 'invalid_transition'; end if;
    update public.work_orders w set status = 'em_andamento' where w.id = p_id returning * into v_wo;
    perform private.wo_touch_participant(p_id);

  elsif p_action = 'complete' then
    if v_wo.status <> 'em_andamento' then raise exception 'invalid_transition'; end if;
    if v_text is null or char_length(v_text) < 10 then raise exception 'summary_required'; end if;
    if char_length(v_text) > 4000 then raise exception 'summary_too_long'; end if;
    if v_wo.requires_safety then raise exception 'safety_checklist_pending'; end if;
    insert into public.work_order_completions (work_order_id, cycle, summary, completed_by)
    values (p_id, v_wo.completion_count + 1, v_text, auth.uid());
    update public.work_orders w set status = 'concluida' where w.id = p_id returning * into v_wo;
    perform private.wo_touch_participant(p_id);

  elsif p_action = 'reopen' then
    if v_wo.status <> 'concluida' then raise exception 'invalid_transition'; end if;
    if v_text is null or char_length(v_text) < 3 then raise exception 'reopen_reason_required'; end if;
    if char_length(v_text) > 500 then raise exception 'reopen_reason_too_long'; end if;
    update public.work_orders w set status = 'em_andamento', reopen_reason = v_text where w.id = p_id returning * into v_wo;

  else
    raise exception 'invalid_transition';
  end if;

  return query select v_wo.id, v_wo.code, v_wo.version;
end;
$$;

-- Diagnóstico e observações (salvamento explícito).
create function private.wo_save_execution(
  p_id uuid,
  p_expected_version integer,
  p_diagnosis text,
  p_observations text
)
returns table (id uuid, code text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wo public.work_orders;
  v_diag text := nullif(btrim(p_diagnosis), '');
  v_obs text := nullif(btrim(p_observations), '');
begin
  v_wo := private.wo_lock(p_id);
  if v_wo.status in ('concluida', 'cancelada') then
    raise exception 'work_order_final';
  end if;
  if p_expected_version is null or v_wo.version <> p_expected_version then
    raise exception 'version_conflict';
  end if;
  if v_wo.status not in ('em_andamento', 'pausada') then
    raise exception 'execution_not_editable';
  end if;
  if char_length(v_diag) > 4000 or char_length(v_obs) > 4000 then
    raise exception 'execution_text_too_long';
  end if;

  update public.work_orders w
  set diagnosis = v_diag, observations = v_obs
  where w.id = p_id
  returning * into v_wo;
  perform private.wo_touch_participant(p_id);

  return query select v_wo.id, v_wo.code, v_wo.version;
end;
$$;

-- ---------------------------------------------------------------------------
-- Participantes manuais
-- ---------------------------------------------------------------------------
create function private.wo_participant_candidates(p_work_order_id uuid)
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name
  from public.work_orders w
  join public.profiles p
    on p.sector_id = w.sector_id and p.role = 'funcionario' and p.active
  where w.id = p_work_order_id
    and w.status not in ('cancelada')
    and (
      private.is_manager()
      or (
        private.in_sector(w.sector_id)
        and w.status <> 'concluida'
        and exists (
          select 1 from public.work_order_participants x
          where x.work_order_id = w.id and x.user_id = auth.uid()
        )
      )
    )
    and not exists (
      select 1 from public.work_order_participants x
      where x.work_order_id = w.id and x.user_id = p.id
    )
  order by p.full_name;
$$;

create function private.wo_add_participant(p_work_order_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wo public.work_orders;
  v_manager boolean := private.is_manager();
begin
  -- FOR UPDATE serializa com transições finais concorrentes.
  v_wo := private.wo_lock(p_work_order_id);
  if v_wo.status = 'cancelada' or (v_wo.status = 'concluida' and not v_manager) then
    raise exception 'work_order_final';
  end if;
  if not v_manager and not exists (
    select 1 from public.work_order_participants x
    where x.work_order_id = v_wo.id and x.user_id = auth.uid()
  ) then
    raise exception 'participant_required';
  end if;
  if not exists (
    select 1 from public.profiles p
    join public.sectors s on s.id = p.sector_id
    where p.id = p_user_id
      and p.role = 'funcionario'
      and p.active
      and s.active
      and p.sector_id = v_wo.sector_id
  ) then
    raise exception 'participant_not_eligible';
  end if;

  insert into public.work_order_participants (work_order_id, user_id, origin, added_by)
  values (v_wo.id, p_user_id, 'manual', auth.uid())
  on conflict on constraint work_order_participants_pkey do nothing;
  if not found then
    raise exception 'participant_exists';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Materiais
-- ---------------------------------------------------------------------------
create function private.wo_add_material(
  p_work_order_id uuid,
  p_description text,
  p_unit text,
  p_quantity numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wo public.work_orders;
  v_id uuid;
begin
  v_wo := private.wo_lock(p_work_order_id);
  if v_wo.status = 'cancelada' or (v_wo.status = 'concluida' and not private.is_manager()) then
    raise exception 'work_order_final';
  end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity > 999999 then
    raise exception 'material_quantity_invalid';
  end if;
  if p_description is null or char_length(btrim(p_description)) not between 2 and 200
     or p_unit is null or char_length(btrim(p_unit)) not between 1 and 20 then
    raise exception 'material_invalid';
  end if;

  insert into public.work_order_materials (work_order_id, description, unit, quantity, created_by)
  values (v_wo.id, btrim(p_description), btrim(p_unit), p_quantity, auth.uid())
  returning work_order_materials.id into v_id;
  perform private.wo_touch_participant(v_wo.id);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Fotos: reserva, confirmação e remoção
-- ---------------------------------------------------------------------------
create function private.wo_photo_reserve(p_work_order_id uuid, p_mime_type text, p_size_bytes integer)
returns table (id uuid, storage_path text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wo public.work_orders;
  v_id uuid := gen_random_uuid();
  v_path text;
begin
  -- FOR UPDATE na OS serializa reservas simultâneas (impede a 11ª foto).
  v_wo := private.wo_lock(p_work_order_id);
  if v_wo.status = 'cancelada' or (v_wo.status = 'concluida' and not private.is_manager()) then
    raise exception 'work_order_final';
  end if;
  if p_mime_type is null or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'photo_type_invalid';
  end if;
  if p_size_bytes is null or p_size_bytes < 1 or p_size_bytes > 5242880 then
    raise exception 'photo_too_large';
  end if;
  if (
    select count(*) from public.work_order_photos ph
    where ph.work_order_id = v_wo.id
      and (ph.status = 'ready'
           or (ph.status = 'pending' and ph.created_at > now() - private.photo_reservation_ttl()))
  ) >= 10 then
    raise exception 'photo_limit_reached';
  end if;

  v_path := v_wo.id::text || '/' || v_id::text || '.'
    || case p_mime_type when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end;
  insert into public.work_order_photos (id, work_order_id, storage_path, mime_type, size_bytes, created_by)
  values (v_id, v_wo.id, v_path, p_mime_type, p_size_bytes, auth.uid());
  return query select v_id, v_path;
end;
$$;

create function private.wo_photo_confirm(p_photo_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_photo public.work_order_photos;
  v_wo public.work_orders;
  v_size bigint;
  v_mime text;
begin
  select * into v_photo from public.work_order_photos ph where ph.id = p_photo_id;
  if not found or v_photo.created_by is distinct from auth.uid() then
    raise exception 'photo_not_found';
  end if;
  v_wo := private.wo_lock(v_photo.work_order_id);
  select * into v_photo from public.work_order_photos ph where ph.id = p_photo_id for update;
  if v_photo.status = 'ready' then
    return; -- confirmação repetida
  end if;
  if v_photo.status <> 'pending' then
    raise exception 'photo_not_found';
  end if;
  if v_wo.status = 'cancelada' or (v_wo.status = 'concluida' and not private.is_manager()) then
    raise exception 'work_order_final';
  end if;

  select (o.metadata ->> 'size')::bigint, o.metadata ->> 'mimetype'
  into v_size, v_mime
  from storage.objects o
  where o.bucket_id = 'os-fotos' and o.name = v_photo.storage_path;
  if not found then
    raise exception 'photo_upload_missing';
  end if;
  if v_size is null or v_size < 1 or v_size > 5242880 then
    raise exception 'photo_too_large';
  end if;
  if v_mime is distinct from v_photo.mime_type then
    raise exception 'photo_type_invalid';
  end if;
  -- Limite rígido também na confirmação (reserva expirada não abre 11ª vaga).
  if (
    select count(*) from public.work_order_photos ph
    where ph.work_order_id = v_wo.id and ph.status = 'ready'
  ) >= 10 then
    raise exception 'photo_limit_reached';
  end if;

  update public.work_order_photos ph
  set status = 'ready', confirmed_at = now(), size_bytes = v_size::integer
  where ph.id = p_photo_id;
  perform private.wo_touch_participant(v_wo.id);
end;
$$;

-- Marca como removida e devolve o caminho para o cliente apagar o objeto.
create function private.wo_photo_remove(p_photo_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_photo public.work_order_photos;
  v_wo public.work_orders;
  v_manager boolean := private.is_manager();
begin
  select * into v_photo from public.work_order_photos ph where ph.id = p_photo_id;
  if not found then
    raise exception 'photo_not_found';
  end if;
  v_wo := private.wo_lock(v_photo.work_order_id);
  select * into v_photo from public.work_order_photos ph where ph.id = p_photo_id for update;

  if v_photo.status = 'removed' then
    if v_photo.removed_by is distinct from auth.uid() then
      raise exception 'photo_not_found';
    end if;
    return v_photo.storage_path; -- remoção repetida pelo mesmo ator
  end if;

  if v_photo.status = 'pending' then
    -- Reserva abandonada: só quem reservou (ou gestor) desfaz.
    if not v_manager and v_photo.created_by is distinct from auth.uid() then
      raise exception 'photo_not_found';
    end if;
  elsif not v_manager then
    if v_photo.created_by is distinct from auth.uid() then
      raise exception 'photo_not_owner';
    end if;
    if v_wo.status in ('concluida', 'cancelada') then
      raise exception 'work_order_final';
    end if;
  end if;

  update public.work_order_photos ph
  set status = 'removed', removed_by = auth.uid(), removed_at = now()
  where ph.id = p_photo_id;
  return v_photo.storage_path;
end;
$$;

-- Rotina de limpeza (service_role/postgres): expira reservas antigas.
-- Os objetos correspondentes (se existirem) devem ser apagados pela Storage API
-- com service_role; ver docs/06. Não apaga metadados (trilha preservada).
create function private.wo_photo_expire_reservations()
returns integer
language sql
security definer
set search_path = ''
as $$
  with expired as (
    update public.work_order_photos ph
    set status = 'removed', removed_at = now()
    where ph.status = 'pending' and ph.created_at <= now() - private.photo_reservation_ttl()
    returning 1
  )
  select count(*)::integer from expired;
$$;

-- Funções usadas pelas policies do Storage.
create function private.photo_can_upload(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.work_order_photos ph
    join public.work_orders w on w.id = ph.work_order_id
    where ph.storage_path = p_name
      and ph.status = 'pending'
      and ph.created_by = auth.uid()
      and ph.created_at > now() - private.photo_reservation_ttl()
      and w.status <> 'cancelada'
      and (
        private.is_manager()
        or (private.in_sector(w.sector_id) and w.status <> 'concluida')
      )
  );
$$;

create function private.photo_can_read(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.work_order_photos ph
    join public.work_orders w on w.id = ph.work_order_id
    where ph.storage_path = p_name
      and ph.status = 'ready'
      and (private.is_manager() or private.in_sector(w.sector_id))
  );
$$;

-- Apagar objeto: só a reserva própria ainda pendente ou a foto que o próprio ator removeu.
create function private.photo_can_delete(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_use_app() and exists (
    select 1
    from public.work_order_photos ph
    where ph.storage_path = p_name
      and (
        (ph.status = 'pending' and ph.created_by = auth.uid())
        or (ph.status = 'removed' and ph.removed_by = auth.uid())
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Históricos e contagens
-- ---------------------------------------------------------------------------
-- Histórico individual: projeção mínima, preservada mesmo se a OS mudar de setor.
create function private.wo_individual_history(p_user_id uuid)
returns table (
  work_order_id uuid,
  code text,
  title text,
  status public.wo_status,
  sector_name text,
  origin text,
  joined_at timestamptz,
  last_completed_at timestamptz,
  can_open boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_target uuid := coalesce(p_user_id, auth.uid());
  v_manager boolean := private.is_manager();
begin
  if not v_manager and not (v_target = auth.uid() and private.can_use_app()) then
    raise exception 'forbidden';
  end if;

  return query
  select w.id, w.code, w.title, w.status, s.name, x.origin, x.created_at,
         (select max(c.completed_at) from public.work_order_completions c where c.work_order_id = w.id),
         (v_manager or private.in_sector(w.sector_id))
  from public.work_order_participants x
  join public.work_orders w on w.id = x.work_order_id
  join public.sectors s on s.id = w.sector_id
  where x.user_id = v_target
  order by x.created_at desc;
end;
$$;

-- "Concluídas hoje": OS atualmente concluídas cujo ciclo atual terminou no dia
-- (America/Sao_Paulo) de p_now. SECURITY INVOKER: a RLS da OS se aplica.
create function private.wo_count_concluded_on(p_now timestamptz)
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::integer
  from public.work_orders w
  join public.work_order_completions c
    on c.work_order_id = w.id and c.cycle = w.completion_count
  where w.status = 'concluida'
    and private.sp_date(c.completed_at) = private.sp_date(p_now);
$$;

-- Nomes básicos de todos os envolvidos na OS visível (sem SELECT amplo em profiles).
create or replace function private.wo_actor_names(p_work_order_id uuid)
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  with wo as (
    select w.id, w.created_by, w.canceled_by, w.reopened_by
    from public.work_orders w
    where w.id = p_work_order_id
      and (private.is_manager() or private.in_sector(w.sector_id))
  ),
  actors as (
    select wo.created_by as actor_id from wo
    union
    select wo.canceled_by from wo where wo.canceled_by is not null
    union
    select wo.reopened_by from wo where wo.reopened_by is not null
    union
    select e.actor_id from public.work_order_events e join wo on wo.id = e.work_order_id
    union
    select x.user_id from public.work_order_participants x join wo on wo.id = x.work_order_id
    union
    select x.added_by from public.work_order_participants x join wo on wo.id = x.work_order_id
    union
    select c.completed_by from public.work_order_completions c join wo on wo.id = c.work_order_id
    union
    select m.created_by from public.work_order_materials m join wo on wo.id = m.work_order_id
    union
    select ph.created_by from public.work_order_photos ph join wo on wo.id = ph.work_order_id
      where ph.status = 'ready'
  )
  select p.id, p.full_name
  from public.profiles p
  join actors a on a.actor_id = p.id;
$$;

-- ---------------------------------------------------------------------------
-- RPCs públicas (SECURITY INVOKER)
-- ---------------------------------------------------------------------------
create function public.wo_start(p_id uuid, p_expected_version integer)
returns table (id uuid, code text, version integer)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_transition(p_id, p_expected_version, 'start', null); $$;

create function public.wo_pause(p_id uuid, p_expected_version integer, p_reason text default null)
returns table (id uuid, code text, version integer)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_transition(p_id, p_expected_version, 'pause', p_reason); $$;

create function public.wo_resume(p_id uuid, p_expected_version integer)
returns table (id uuid, code text, version integer)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_transition(p_id, p_expected_version, 'resume', null); $$;

create function public.wo_complete(p_id uuid, p_expected_version integer, p_summary text)
returns table (id uuid, code text, version integer)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_transition(p_id, p_expected_version, 'complete', p_summary); $$;

create function public.wo_reopen(p_id uuid, p_expected_version integer, p_reason text)
returns table (id uuid, code text, version integer)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_transition(p_id, p_expected_version, 'reopen', p_reason); $$;

create function public.wo_save_execution(
  p_id uuid, p_expected_version integer, p_diagnosis text, p_observations text
)
returns table (id uuid, code text, version integer)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_save_execution(p_id, p_expected_version, p_diagnosis, p_observations); $$;

create function public.wo_participant_candidates(p_work_order_id uuid)
returns table (id uuid, full_name text)
language sql stable security invoker set search_path = ''
as $$ select * from private.wo_participant_candidates(p_work_order_id); $$;

create function public.wo_add_participant(p_work_order_id uuid, p_user_id uuid)
returns void
language sql volatile security invoker set search_path = ''
as $$ select private.wo_add_participant(p_work_order_id, p_user_id); $$;

create function public.wo_add_material(
  p_work_order_id uuid, p_description text, p_unit text, p_quantity numeric
)
returns uuid
language sql volatile security invoker set search_path = ''
as $$ select private.wo_add_material(p_work_order_id, p_description, p_unit, p_quantity); $$;

create function public.wo_photo_reserve(p_work_order_id uuid, p_mime_type text, p_size_bytes integer)
returns table (id uuid, storage_path text)
language sql volatile security invoker set search_path = ''
as $$ select * from private.wo_photo_reserve(p_work_order_id, p_mime_type, p_size_bytes); $$;

create function public.wo_photo_confirm(p_photo_id uuid)
returns void
language sql volatile security invoker set search_path = ''
as $$ select private.wo_photo_confirm(p_photo_id); $$;

create function public.wo_photo_remove(p_photo_id uuid)
returns text
language sql volatile security invoker set search_path = ''
as $$ select private.wo_photo_remove(p_photo_id); $$;

create function public.wo_individual_history(p_user_id uuid default null)
returns table (
  work_order_id uuid, code text, title text, status public.wo_status, sector_name text,
  origin text, joined_at timestamptz, last_completed_at timestamptz, can_open boolean
)
language sql stable security invoker set search_path = ''
as $$ select * from private.wo_individual_history(p_user_id); $$;

create function public.wo_count_concluded_today()
returns integer
language sql stable security invoker set search_path = ''
as $$ select private.wo_count_concluded_on(now()); $$;

-- ---------------------------------------------------------------------------
-- Privilégios de funções
-- ---------------------------------------------------------------------------
revoke all on function
  private.sp_date(timestamptz),
  private.photo_reservation_ttl(),
  private.wo_lock(uuid),
  private.wo_touch_participant(uuid),
  private.wo_transition(uuid, integer, text, text),
  private.wo_save_execution(uuid, integer, text, text),
  private.wo_participant_candidates(uuid),
  private.wo_add_participant(uuid, uuid),
  private.wo_add_material(uuid, text, text, numeric),
  private.wo_photo_reserve(uuid, text, integer),
  private.wo_photo_confirm(uuid),
  private.wo_photo_remove(uuid),
  private.wo_photo_expire_reservations(),
  private.photo_can_upload(text),
  private.photo_can_read(text),
  private.photo_can_delete(text),
  private.wo_individual_history(uuid),
  private.wo_count_concluded_on(timestamptz)
from public, anon, authenticated;

revoke all on function
  public.wo_start(uuid, integer),
  public.wo_pause(uuid, integer, text),
  public.wo_resume(uuid, integer),
  public.wo_complete(uuid, integer, text),
  public.wo_reopen(uuid, integer, text),
  public.wo_save_execution(uuid, integer, text, text),
  public.wo_participant_candidates(uuid),
  public.wo_add_participant(uuid, uuid),
  public.wo_add_material(uuid, text, text, numeric),
  public.wo_photo_reserve(uuid, text, integer),
  public.wo_photo_confirm(uuid),
  public.wo_photo_remove(uuid),
  public.wo_individual_history(uuid),
  public.wo_count_concluded_today()
from public, anon;

-- Implementações privadas: executáveis por authenticated só via RPC pública
-- (schema private não é exposto pela Data API); validam o ator por dentro.
grant execute on function
  private.sp_date(timestamptz),
  private.wo_transition(uuid, integer, text, text),
  private.wo_save_execution(uuid, integer, text, text),
  private.wo_participant_candidates(uuid),
  private.wo_add_participant(uuid, uuid),
  private.wo_add_material(uuid, text, text, numeric),
  private.wo_photo_reserve(uuid, text, integer),
  private.wo_photo_confirm(uuid),
  private.wo_photo_remove(uuid),
  private.photo_can_upload(text),
  private.photo_can_read(text),
  private.photo_can_delete(text),
  private.wo_individual_history(uuid),
  private.wo_count_concluded_on(timestamptz)
to authenticated;

grant execute on function
  public.wo_start(uuid, integer),
  public.wo_pause(uuid, integer, text),
  public.wo_resume(uuid, integer),
  public.wo_complete(uuid, integer, text),
  public.wo_reopen(uuid, integer, text),
  public.wo_save_execution(uuid, integer, text, text),
  public.wo_participant_candidates(uuid),
  public.wo_add_participant(uuid, uuid),
  public.wo_add_material(uuid, text, text, numeric),
  public.wo_photo_reserve(uuid, text, integer),
  public.wo_photo_confirm(uuid),
  public.wo_photo_remove(uuid),
  public.wo_individual_history(uuid),
  public.wo_count_concluded_today()
to authenticated;

grant execute on function private.wo_photo_expire_reservations() to service_role;

-- ---------------------------------------------------------------------------
-- RLS e privilégios de tabelas
-- ---------------------------------------------------------------------------
alter table public.work_order_completions enable row level security;
alter table public.work_order_participants enable row level security;
alter table public.work_order_materials enable row level security;
alter table public.work_order_photos enable row level security;

revoke all on public.work_order_completions, public.work_order_participants,
  public.work_order_materials, public.work_order_photos
from public, anon, authenticated, service_role;

grant select on public.work_order_completions, public.work_order_participants,
  public.work_order_materials, public.work_order_photos
to authenticated, service_role;

-- Leitura segue a visibilidade da OS (a RLS da OS se aplica na subconsulta).
create policy work_order_completions_select_visible_wo
on public.work_order_completions for select to authenticated
using (exists (select 1 from public.work_orders w where w.id = work_order_id));

create policy work_order_participants_select_visible_wo
on public.work_order_participants for select to authenticated
using (exists (select 1 from public.work_orders w where w.id = work_order_id));

create policy work_order_materials_select_visible_wo
on public.work_order_materials for select to authenticated
using (exists (select 1 from public.work_orders w where w.id = work_order_id));

create policy work_order_photos_select_ready_visible_wo
on public.work_order_photos for select to authenticated
using (status = 'ready' and exists (select 1 from public.work_orders w where w.id = work_order_id));

-- ---------------------------------------------------------------------------
-- Storage: bucket privado os-fotos e policies por reserva
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('os-fotos', 'os-fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Sem policy de UPDATE: upsert/substituição de objeto é negado.
create policy os_fotos_insert_reserved
on storage.objects for insert to authenticated
with check (bucket_id = 'os-fotos' and (select private.photo_can_upload(name)));

-- Leitura: fotos prontas de OS visíveis. O DELETE da Storage API exige SELECT,
-- então quem pode apagar (reserva própria pendente/foto que removeu) também vê o objeto.
create policy os_fotos_select_ready_or_deletable
on storage.objects for select to authenticated
using (
  bucket_id = 'os-fotos'
  and ((select private.photo_can_read(name)) or (select private.photo_can_delete(name)))
);

create policy os_fotos_delete_own_pending_or_removed
on storage.objects for delete to authenticated
using (bucket_id = 'os-fotos' and (select private.photo_can_delete(name)));
