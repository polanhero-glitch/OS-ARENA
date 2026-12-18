-- P-09 pendente: uma OS marcada com requires_safety = true não pode deixar de exigir
-- o registro de segurança por edição administrativa. A trava vale para qualquer caminho
-- de UPDATE (wo_update, UPDATE direto e service_role) porque é um trigger na tabela.
-- Marcar (false -> true) continua permitido. Quando a P-09 for aprovada, a regra final
-- deve substituir esta trava em uma migration própria.

create function private.work_orders_lock_requires_safety()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.requires_safety and not new.requires_safety then
    raise exception 'safety_requirement_locked';
  end if;
  return new;
end;
$$;

revoke all on function private.work_orders_lock_requires_safety() from public, anon, authenticated;

create trigger work_orders_lock_requires_safety
before update of requires_safety on public.work_orders
for each row
when (old.requires_safety and not new.requires_safety)
execute function private.work_orders_lock_requires_safety();
