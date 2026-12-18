#!/usr/bin/env bash
# Teste de concorrência da execução das OS (Etapa 5) — somente Supabase LOCAL.
# 1. N sessões tentam INICIAR a mesma OS com a mesma versão: só uma vence.
# 2. N sessões tentam CONCLUIR a mesma OS com a mesma versão: um único relatório.
# 3. N sessões reservam FOTOS em paralelo na mesma OS: no máximo 10 por OS.
# Cria um funcionário fictício (@teste.local) e uma OS fictícia; depois rode
# `npx supabase db reset` para limpar. Não usa projeto remoto.
set -euo pipefail

N="${1:-15}"
CONTAINER="${SUPABASE_DB_CONTAINER:-supabase_db_OS_ARENA}"
MANAGER="0c0c0c0c-0000-4000-a000-00000000c0c1"
WORKER="0c0c0c0c-0000-4000-a000-00000000c0c2"
TAG="Execucao concorrente $(date +%s)"

psql_q() { docker exec "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -tAq -c "$1"; }
# Executa como usuário autenticado; erros esperados (perdedores) não interrompem o script.
as_user() {
  docker exec "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -tAq -c "
  begin;
  select set_config('request.jwt.claims', '{\"sub\":\"$1\",\"role\":\"authenticated\"}', true);
  set local role authenticated;
  $2;
  commit;" > /dev/null 2>&1 || true
}

SECTOR=$(psql_q "select id from public.sectors where active order by name limit 1")
CATEGORY=$(psql_q "select id from public.categories where active order by name limit 1")
LOCATION=$(psql_q "select id from public.locations where active order by name limit 1")

psql_q "
insert into auth.users (id, instance_id, aud, role, email, encrypted_password) values
  ('$MANAGER', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'exec-gestor@teste.local', 'x'),
  ('$WORKER', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'exec-func@teste.local', 'x')
on conflict (id) do nothing;
insert into public.profiles (id, full_name, role, sector_id, active, must_change_password) values
  ('$MANAGER', 'Gestor Execucao Teste', 'gestor', null, true, false),
  ('$WORKER', 'Funcionario Execucao Teste', 'funcionario', '$SECTOR', true, false)
on conflict (id) do nothing;"

WO=$(docker exec "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -tAq -c "
begin;
select set_config('request.jwt.claims', '{\"sub\":\"$MANAGER\",\"role\":\"authenticated\"}', true);
set local role authenticated;
select id from public.wo_create(gen_random_uuid(), '$TAG', 'OS fictícia de teste de concorrência da execução.',
  '$CATEGORY', '$SECTOR', '$LOCATION');
commit;" | grep -E '^[0-9a-f-]{36}$')
FAIL=0
check() { if [[ "$2" == "$3" ]]; then echo "PASS: $1 ($2)"; else echo "FAIL: $1 (obtido $2, esperado $3)" >&2; FAIL=1; fi; }

# 1. Início concorrente com a mesma versão.
V=$(psql_q "select version from public.work_orders where id = '$WO'")
for _ in $(seq 1 "$N"); do as_user "$WORKER" "select public.wo_start('$WO', $V)" & done
wait
check "status após $N inícios simultâneos" "$(psql_q "select status from public.work_orders where id = '$WO'")" "em_andamento"
check "eventos iniciada" "$(psql_q "select count(*) from public.work_order_events where work_order_id = '$WO' and type = 'iniciada'")" "1"
check "versão avançou uma vez" "$(psql_q "select version from public.work_orders where id = '$WO'")" "$((V + 1))"

# 2. Conclusão concorrente com a mesma versão (OS sem exigência de segurança).
V=$(psql_q "select version from public.work_orders where id = '$WO'")
for i in $(seq 1 "$N"); do
  as_user "$WORKER" "select public.wo_complete('$WO', $V, 'Relatório fictício concorrente número $i.')" &
done
wait
check "status após $N conclusões simultâneas" "$(psql_q "select status from public.work_orders where id = '$WO'")" "concluida"
check "relatórios de conclusão" "$(psql_q "select count(*) from public.work_order_completions where work_order_id = '$WO'")" "1"
check "eventos concluida" "$(psql_q "select count(*) from public.work_order_events where work_order_id = '$WO' and type = 'concluida'")" "1"

# 3. Reservas de foto em paralelo (gestor pode registrar em OS concluída): limite de 10 por OS.
for _ in $(seq 1 "$N"); do
  as_user "$MANAGER" "select * from public.wo_photo_reserve('$WO', 'image/jpeg', 1000)" &
done
wait
check "reservas de foto após $N tentativas" \
  "$(psql_q "select count(*) from public.work_order_photos where work_order_id = '$WO' and status <> 'removed'")" "10"

if [[ "$FAIL" == "0" ]]; then echo "PASS: concorrência da execução"; else exit 1; fi
