#!/usr/bin/env bash
# Teste de concorrência do código das OS (somente Supabase LOCAL).
# Abre N OS em sessões paralelas e confere códigos únicos e sequência contínua.
# Cria um gestor fictício (@teste.local) e N OS fictícias; depois rode
# `npx supabase db reset` para limpar. Não usa projeto remoto.
set -euo pipefail

N="${1:-60}"
CONTAINER="${SUPABASE_DB_CONTAINER:-supabase_db_OS_ARENA}"
ACTOR="0c0c0c0c-0000-4000-a000-00000000c0c0"
TAG="Concorrencia $(date +%s)"

psql_q() { docker exec "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -tAq -c "$1"; }

psql_q "
insert into auth.users (id, instance_id, aud, role, email, encrypted_password)
values ('$ACTOR', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'concorrencia@teste.local', 'x')
on conflict (id) do nothing;
insert into public.profiles (id, full_name, role, sector_id, active, must_change_password)
values ('$ACTOR', 'Gestor Concorrencia', 'gestor', null, true, false)
on conflict (id) do nothing;"

SECTOR=$(psql_q "select id from public.sectors where active order by name limit 1")
CATEGORY=$(psql_q "select id from public.categories where active order by name limit 1")
LOCATION=$(psql_q "select id from public.locations where active order by name limit 1")

echo "Abrindo $N OS em paralelo..."
for i in $(seq 1 "$N"); do
  psql_q "
  begin;
  select set_config('request.jwt.claims', '{\"sub\":\"$ACTOR\",\"role\":\"authenticated\"}', true);
  set local role authenticated;
  select code from public.wo_create(gen_random_uuid(), '$TAG $i', 'OS fictícia de teste de concorrência.',
    '$CATEGORY', '$SECTOR', '$LOCATION');
  commit;" > /dev/null &
done
wait

RESULT=$(psql_q "
select count(*) || ' ' || count(distinct code) || ' '
  || (max(split_part(code, '-', 3)::int) - min(split_part(code, '-', 3)::int) + 1) || ' '
  || count(distinct split_part(code, '-', 2))
from public.work_orders where title like '$TAG %'")
read -r TOTAL DISTINCT SPAN YEARS <<< "$RESULT"
EVENTS=$(psql_q "select count(*) from public.work_order_events e join public.work_orders w on w.id = e.work_order_id
  where w.title like '$TAG %' and e.type = 'criada'")

echo "OS criadas: $TOTAL | códigos distintos: $DISTINCT | amplitude da sequência: $SPAN | anos: $YEARS | eventos criada: $EVENTS"
if [[ "$TOTAL" == "$N" && "$DISTINCT" == "$N" && "$SPAN" == "$N" && "$YEARS" == "1" && "$EVENTS" == "$N" ]]; then
  echo "PASS: $N códigos únicos, sequência contínua e um evento por OS."
else
  echo "FAIL" >&2
  exit 1
fi
