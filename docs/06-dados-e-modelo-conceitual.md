# 06 — Modelo de dados

Especificação para as migrations da Etapa 2 (Supabase Postgres). Convenções: identificadores minúsculos `snake_case`; PK `uuid default gen_random_uuid()`; `created_at/updated_at timestamptz default now()`; textos com `check (char_length(...))`; FKs `on delete restrict` (nada histórico é apagado) e todas indexadas.

## Tipos
- `app_role`: `gestor`, `funcionario`
- `wo_status`: `aberta`, `em_andamento`, `pausada`, `concluida`, `cancelada`
- `wo_priority`: `baixa`, `normal`, `alta`, `urgente` **[P-07]**
- `wo_event_type`: `criada`, `iniciada`, `pausada`, `retomada`, `concluida`, `cancelada`, `reaberta`, `setor_alterado`
- `safety_answer`: `sim`, `nao_se_aplica`

## Tabelas (schema `public`)

**profiles** — 1:1 com `auth.users`
`id uuid PK → auth.users(id)`, `full_name text not null (2–80)`, `role app_role not null default 'funcionario'`, `active bool not null default true`, timestamps. E-mail fica em `auth.users` (exposto ao gestor pela Edge Function).

**sectors** — `id`, `name text unique not null (2–60)`, `active bool default true`, timestamps. **[P-01]** nomes reais.

**user_sectors** — `user_id → profiles`, `sector_id → sectors`, PK (`user_id`,`sector_id`); índice em `sector_id`.

**categories** — `id`, `name text unique not null`, `active bool`. **[P-06]**

**locations** — `id`, `name text unique not null`, `active bool`. **[P-08]**

**work_order_counters** — `year int PK`, `last_value int not null`. Sem acesso do cliente.

**work_orders**
| Coluna | Regra |
|---|---|
| `id uuid PK` | aceita UUID enviado pelo cliente (idempotência) |
| `code text unique not null` | gerado por trigger, formato `OS-AAAA-NNNN` |
| `title`, `description` | 3–120; ≤4000 |
| `category_id`, `sector_id`, `location_id` | FKs; location opcional |
| `location_detail text` | ≤200 |
| `priority wo_priority not null default 'normal'` | |
| `status wo_status not null default 'aberta'` | só muda por RPC |
| `safety_required bool default false` | |
| `safety_risks`, `safety_precautions text` | ≤1000 |
| `safety_ppe`, `safety_area_isolated`, `safety_energy_locked safety_answer` | nulos até responder |
| `diagnosis`, `observations`, `execution_summary text` | ≤4000 |
| `opened_by → profiles`, `opened_at` | servidor |
| `started_at`, `completed_by`, `completed_at`, `canceled_by`, `canceled_at`, `cancel_reason` | servidor |
| `version int not null default 1` | incrementado a cada update (concorrência) |

Checks: `status='concluida'` ⇒ `completed_at`/`completed_by`/`execution_summary` não nulos; `status='cancelada'` ⇒ `canceled_*` e `cancel_reason` não nulos.
Índices: `(sector_id, status)`, `(status, priority, opened_at desc)`, `opened_at desc`, FKs; `pg_trgm` em `title` só se a busca ficar lenta (não na V1).

**work_order_participants** — `work_order_id`, `user_id`, PK composta; `source text check in ('acao','manual')`, `added_by → profiles`, `added_at`. Índice `(user_id, added_at desc)` para o histórico individual.

**work_order_events** — `id bigint identity PK`, `work_order_id`, `type wo_event_type`, `actor_id → profiles`, `note text ≤300`, `created_at`. Índice `(work_order_id, created_at)`. Somente inserção por trigger; sem update/delete.

**work_order_materials** — `id`, `work_order_id`, `description (1–120)`, `unit text check in (...)`, `quantity numeric(12,3) check > 0`, `created_by`, timestamps.

**work_order_attachments** — `id`, `work_order_id`, `storage_path text unique` (`{work_order_id}/{id}.{ext}`), `mime_type check in ('image/jpeg','image/png','image/webp')`, `size_bytes int check ≤ 5242880`, `caption ≤140`, `created_by`, `created_at`. Trigger limita 10 por OS.

## Geração do código
Trigger `BEFORE INSERT` em `work_orders` (função em schema `private`):
1. `y := extract(year from now() at time zone 'America/Sao_Paulo')`.
2. `insert into work_order_counters(year,last_value) values (y,1) on conflict (year) do update set last_value = work_order_counters.last_value + 1 returning last_value` — a linha do ano fica bloqueada até o commit, serializando inserções concorrentes; rollback devolve o número (sem lacunas).
3. `code := 'OS-' || y || '-' || lpad(n::text, 4, '0')` (acima de 9999 cresce para 5 dígitos).
Garantia final: `UNIQUE(code)`. O cliente nunca envia `code`.

## Transições (RPCs)
Funções `public.wo_start`, `wo_pause(note)`, `wo_resume`, `wo_complete`, `wo_cancel(reason)`, `wo_reopen(reason)`, todas `(p_id uuid, p_version int)`, `SECURITY INVOKER`, `set search_path = ''`. Cada uma:
- `update work_orders set status=…, version=version+1 … where id=p_id and version=p_version and status in (origens válidas)` — RLS decide se o usuário pode; 0 linhas ⇒ erro `conflito_ou_sem_permissao`.
- registra participante (`source='acao'`) quando aplicável.
Trigger `BEFORE UPDATE` (guarda): valida transição, papel e pré-requisitos de conclusão; impede funcionário de alterar colunas administrativas; preenche `*_at`/`*_by` com `now()`/`auth.uid()`; incrementa `version` em qualquer update. Trigger `AFTER UPDATE/INSERT` (`SECURITY DEFINER`, schema `private`) grava `work_order_events`.

## Retenção
Sem DELETE em `work_orders`, `events`, `participants` (nenhuma política). Desativar usuário preserva tudo. Storage sem rotina de limpeza na V1.
