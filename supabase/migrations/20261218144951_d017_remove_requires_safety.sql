-- D-017 (18/12/2026): a V1 não tem checklist, formulário nem registro de segurança
-- operacional. Esta migration retira definitivamente o mecanismo legado:
--   * trava provisória work_orders_lock_requires_safety (migration 20261218142933);
--   * bloqueios safety_checklist_pending na conclusão (trigger e wo_transition);
--   * parâmetro p_requires_safety das RPCs wo_create/wo_update;
--   * coluna public.work_orders.requires_safety.
-- Migrations anteriores permanecem intactas. Nenhum mecanismo substituto é criado.

-- ---------------------------------------------------------------------------
-- 1. Trava provisória da P-09
-- ---------------------------------------------------------------------------
drop trigger work_orders_lock_requires_safety on public.work_orders;
drop function private.work_orders_lock_requires_safety();

-- ---------------------------------------------------------------------------
-- 2. RPCs de criação/edição com a assinatura antiga (públicas antes das privadas,
--    pois as públicas chamam as privadas). Sem CASCADE: só estas funções dependem.
-- ---------------------------------------------------------------------------
drop function public.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean);
drop function public.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean);
drop function private.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean);
drop function private.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority, boolean);

-- ---------------------------------------------------------------------------
-- 3. Trigger BEFORE UPDATE sem a regra de segurança (demais regras idênticas à Etapa 5)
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
-- 4. Transições sem o bloqueio de conclusão (mesma assinatura; privilégios mantidos)
-- ---------------------------------------------------------------------------
create or replace function private.wo_transition(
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

-- ---------------------------------------------------------------------------
-- 5. Coluna legada (nenhuma view, índice, política ou constraint depende dela)
-- ---------------------------------------------------------------------------
alter table public.work_orders drop column requires_safety;

-- ---------------------------------------------------------------------------
-- 6. RPCs de criação/edição recriadas sem o parâmetro de segurança
-- ---------------------------------------------------------------------------
create function private.wo_create(
  p_id uuid,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text,
  p_priority public.wo_priority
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
    location_detail, priority, code, created_by
  )
  values (
    p_id, btrim(p_title), btrim(p_description), p_category_id, p_sector_id, p_location_id,
    nullif(btrim(p_location_detail), ''), coalesce(p_priority, 'normal'),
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

create function private.wo_update(
  p_id uuid,
  p_expected_version integer,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text,
  p_priority public.wo_priority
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
      priority = p_priority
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

create function public.wo_create(
  p_id uuid,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_sector_id uuid,
  p_location_id uuid,
  p_location_detail text default null,
  p_priority public.wo_priority default 'normal'
)
returns table (id uuid, code text, version integer)
language sql
volatile
security invoker
set search_path = ''
as $$
  select * from private.wo_create(
    p_id, p_title, p_description, p_category_id, p_sector_id, p_location_id,
    p_location_detail, p_priority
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
  p_priority public.wo_priority
)
returns table (id uuid, code text, version integer)
language sql
volatile
security invoker
set search_path = ''
as $$
  select * from private.wo_update(
    p_id, p_expected_version, p_title, p_description, p_category_id, p_sector_id,
    p_location_id, p_location_detail, p_priority
  );
$$;

-- ---------------------------------------------------------------------------
-- 7. Privilégios equivalentes aos da Etapa 4 para as funções recriadas
-- ---------------------------------------------------------------------------
revoke all on function
  private.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority),
  private.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority)
from public, anon, authenticated;

revoke all on function
  public.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority),
  public.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority)
from public, anon;

grant execute on function
  private.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority),
  private.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority)
to authenticated;

grant execute on function
  public.wo_create(uuid, text, text, uuid, uuid, uuid, text, public.wo_priority),
  public.wo_update(uuid, integer, text, text, uuid, uuid, uuid, text, public.wo_priority)
to authenticated;
