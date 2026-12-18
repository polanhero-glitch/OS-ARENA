# 06 — Modelo de dados

Especificação para migrations da V1. Convenções: identificadores `snake_case`; PK `uuid default gen_random_uuid()`; timestamps `timestamptz default now()`; FKs com `on delete restrict` para preservar histórico.

## Tipos
- `app_role`: `gestor`, `funcionario`
- `wo_status`: `aberta`, `em_andamento`, `pausada`, `concluida`, `cancelada`
- `wo_priority`: `baixa`, `normal`, `alta`, `urgente`
- `wo_event_type`: `criada`, `iniciada`, `pausada`, `retomada`, `concluida`, `cancelada`, `reaberta`, `setor_alterado`
- `safety_answer`: `sim`, `nao_se_aplica`

## Tabelas principais

**profiles** — 1:1 com `auth.users`:
`id uuid PK → auth.users(id)`, `full_name text not null (2–80)`, `role app_role not null`, `sector_id uuid null → sectors(id)`, `active bool not null default true`, `must_change_password bool not null default true`, timestamps.
Regra: funcionário precisa ter exatamente um `sector_id`; gestor pode ter setor nulo. Uma coluna FK impede múltiplos setores por funcionário. O backend valida que o setor do funcionário está ativo.

**sectors** — `id`, `name text unique not null (2–60)`, `active bool default true`, timestamps.

**categories** — `id`, `name text unique not null`, `active bool`.

**locations** — `id`, `name text unique not null`, `active bool`.

**work_order_counters** — `year int PK`, `last_value int not null`; sem acesso do cliente.

**work_orders** — `id uuid PK` (UUID fornecido no envio para idempotência); `code text unique not null` (gerado no banco); título/descrição; categoria/setor/local; prioridade; status; indicador e campos de segurança; diagnóstico/observações/resumo da execução; autor/data de abertura; início, conclusão, cancelamento e justificativa; `version int not null default 1`.
Checks de estado exigem completed_by/completed_at/execution_summary quando concluída e cancel_reason/canceled_by/canceled_at quando cancelada. Índices para setor/status, status/prioridade/data e FKs.

**work_order_participants** — `work_order_id`, `user_id`, PK composta; origem `acao|manual`, quem adicionou e data. Índice por usuário/data para histórico individual.

**work_order_events** — ID identity, OS, tipo, ator, nota curta, data. Inserção automática por trigger; sem update/delete.

**work_order_materials** — OS, descrição, unidade, quantidade positiva, autor e timestamps. Não existe saldo de estoque.

**work_order_attachments** — OS, caminho único, MIME permitido, tamanho, legenda, autor, data e estado `pending|ready`. Máximo 5 MB por arquivo e 10 por OS.

## Código OS
Trigger `BEFORE INSERT` gera `OS-AAAA-NNNN` no fuso `America/Sao_Paulo` usando contador anual em tabela restrita, upsert transacional e UNIQUE. Linha do contador serializa inserções concorrentes. Cliente nunca envia o código. Acima de 9999, número expande sem truncar.

## Transições e concorrência
RPCs `wo_start`, `wo_pause`, `wo_resume`, `wo_complete`, `wo_cancel`, `wo_reopen`, com ID e versão esperada. Cada RPC faz UPDATE condicionado a `id`, `version` e status de origem, mas **não incrementa `version` diretamente**. Um único trigger BEFORE UPDATE define `NEW.version = OLD.version + 1`, exatamente uma vez por update. Se nenhuma linha for atualizada, retornar conflito ou falta de permissão. O trigger também valida transição, ator, colunas permitidas e pré-requisitos; não duplicar incremento.

Gestores ativos podem agir em qualquer setor; funcionários ativos somente no próprio setor. Reabrir é exclusivo de gestor e exige motivo. Cada ação operacional registra o participante e evento na mesma transação.

## Participantes
Atores de ações operacionais são adicionados automaticamente. Gestor ou participante registrado pode adicionar funcionário ativo do setor da OS. Histórico individual deriva desta tabela.

## Fotos — limite robusto de 10 por OS
Não confiar apenas em contador no frontend ou trigger executado depois do upload. Fluxo:
1. Criar reserva/metadado `pending` na tabela `work_order_attachments`.
2. Trigger BEFORE INSERT bloqueia a linha pai de `work_orders` (`FOR UPDATE`) e conta reservas + anexos ativos, serializando reservas concorrentes; rejeita a 11ª.
3. Storage INSERT policy exige uma reserva `pending` cujo caminho corresponda exatamente ao objeto e cuja OS seja acessível ao usuário.
4. Após upload confirmado, atualizar a reserva para `ready`; somente `ready` pode ser lido.
5. Em falha, remover a reserva pendente e qualquer objeto parcial. Prever limpeza de reservas órfãs.
6. Não permitir upsert/substituição de caminho. Remoção deve limpar objeto e metadado de forma consistente.

## Bootstrap do primeiro gestor
O sistema não pode depender de um gestor pré-existente para criar o primeiro gestor. Definir um procedimento único de bootstrap, executado pelo responsável do projeto em ambiente confiável (Dashboard/CLI/script local protegido), usando segredo apenas fora do frontend e fora do Git. Criar primeira conta Auth + profile gestor; depois o primeiro gestor pode criar a segunda conta pela Edge Function. Não criar endpoint público de bootstrap nem deixar segredo em seed/repositório.

## Retenção
Sem DELETE em OS, eventos e participantes. Desativar usuário preserva registros históricos.
