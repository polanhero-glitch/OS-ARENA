# Estado atual — OS ARENA

**Atualizado:** 18/12/2026  
**Versão do plano:** 2.0  
**Etapa atual:** Etapas 0–4 aprovadas; Etapa 5 implementada em 18/12/2026, aguardando revisão, com aceite parcialmente bloqueado pela pendência P-09.  
**Repositório:** `polanhero-glitch/OS-ARENA`, branch `main`.  
**Commit da Etapa 3:** [`8b75446`](https://github.com/polanhero-glitch/OS-ARENA/commit/8b75446bfb7d9d855d0c0fb15cefee85ef72e405).

## Etapa 3 — aprovada
A aprovação considera o relatório de execução do Claude Code, aceito pelo usuário, e a confirmação de que o commit está publicado na `main`. Não foi realizada auditoria independente linha a linha.

Implementado:
- Migration `20261218030856_auth_profiles_sectors.sql`: setores, perfis, helpers privados, RLS/GRANTs e operações administrativas.
- Edge Function `admin-users` para gestão de contas por gestor autorizado.
- Bootstrap local do primeiro gestor, sem endpoint público.
- Frontend com Supabase Auth real: login, restauração de sessão, logout e troca obrigatória de senha.
- Documentação local em `docs/18-auth-local.md`.
- Sem OS reais no banco, Storage, projeto remoto ou deploy.

### Evidências relatadas pelo Claude Code
- `supabase db reset`: OK.
- pgTAP: 3 arquivos, 68 testes aprovados.
- Edge Function: 21 testes aprovados.
- E2E local Auth/REST/Edge Function: 32/32 verificações aprovadas.
- Navegador: login inválido, troca obrigatória, persistência de sessão e logout verificados.
- Typecheck, oxlint (0 avisos) e build aprovados.
- Scan de segredos sem achados, conforme relatório.

### Pendências conhecidas
- Quatro alertas moderados `npm audit` em `minimatch/glob` via `workbox-build`; não aplicar downgrade automático.
- CORS precisa ser revalidado quando houver ambiente hospedado.
- Tipos gerados do Supabase: adotados na Etapa 4.
- Nomes reais de setores/categorias/locais, dados de usuários, hospedagem e SMTP continuam fora do escopo; usar dados fictícios.
- Repositório público por decisão do usuário: nunca inserir segredos, dados reais, fotos operacionais ou senhas temporárias.

## Etapa 4 — aprovada em 18/12/2026
Commit: [`0748293`](https://github.com/polanhero-glitch/OS-ARENA/commit/07482931a3734794635b97663933484c824639b8), confirmado na `main` (branch idêntica ao commit). A aprovação considera o relatório do Claude Code, aceito pelo usuário, e uma revisão direcionada nesta conversa da migration, RPCs, RLS e fluxos principais. Não equivale a auditoria independente linha a linha de todo o repositório.

Implementado:
- Migration `20261218125222_etapa4_work_orders_core.sql`: `categories`, `locations`, `work_orders`, `work_order_events`, contador privado `private.work_order_counters`.
- Código `OS-AAAA-NNNN` gerado no banco (ano em America/Sao_Paulo), único, com bloqueio por linha do contador; criação concorrente sem duplicidade.
- `code`, `created_by`, `created_at`, status inicial, ator de cancelamento e eventos definidos por triggers/RPCs no servidor.
- RPCs públicas `wo_create`, `wo_update`, `wo_cancel`, `wo_actor_names` (SECURITY INVOKER) chamando implementações privadas; somente gestor ativo cria, edita OS não final e cancela com motivo obrigatório.
- DELETE bloqueado em OS, eventos e contadores (inclusive para `service_role`).
- RLS: gestor vê todas as OS; funcionário vê só as do próprio setor, incluindo finais. Catálogos: gestor cria/edita/desativa; funcionário lê só itens ativos.
- Eventos: `criada`, `setor_alterado`, `cancelada`.
- Tipos gerados `src/types/database.ts`; cliente Supabase tipado.
- Telas integradas a dados reais: início, lista com busca/filtros (código, status, setor, prioridade, categoria, período), detalhe com eventos, formulário de criação/edição, cancelamento com confirmação, catálogos. Estados vazio, carregando e erro (sem fallback para demonstração).
- Seed fictício: setores Alfa/Beta/Gama (+1 inativo), categorias e locais (+1 inativo de cada), sem usuários e sem OS.

### Testes executados
- `supabase db reset` + `supabase test db`: 4 arquivos, 132 testes pgTAP aprovados (64 novos da Etapa 4).
- `scripts/test-wo-concurrency.sh 60`: 60 criações paralelas, códigos únicos, sequência contínua, um evento por OS.
- `supabase db advisors --local`: sem achados.
- E2E no navegador (usuários fictícios locais, removidos depois com `db reset`): criação, edição com troca de setor, cancelamento com motivo, filtros, catálogos, isolamento por setor de dois funcionários, bloqueio de telas de gestor, layout móvel 375 px, console sem erros.
- `npm run typecheck`, `oxlint` e `npm run build`: aprovados.

### Divergências e pendências
- Prioridade `media` renomeada para `normal` (alinhado a `docs/06`).
- Tela de usuários ainda usa dados de demonstração; integração com a Edge Function `admin-users` não fez parte do escopo da Etapa 4.
- Funcionário vê categoria/local inativo como "—" (lê só itens ativos).
- Corrida em criação idempotente pode consumir um número do contador; lacunas na sequência são aceitas, duplicidade não.
- Histórico individual e "Concluídas hoje" dependiam da Etapa 5 (implementados nela).
- `npm audit`: 4 alertas moderados (`minimatch` via `workbox-build`); a única correção é `--force` com quebra de `vite-plugin-pwa` — não aplicada.
- CORS a revalidar em ambiente hospedado.

**Fora da Etapa 4 (não iniciado):** iniciar/pausar/retomar/concluir, diagnóstico, fotos/Storage, materiais, participantes, histórico individual (implementados na Etapa 5); notificações, Realtime e offline seguem fora do escopo.

## Etapa 5 — implementada, aguardando revisão; aceite parcialmente bloqueado por P-09
Prompt: [`prompts/etapa-5-execucao-historicos.md`](../prompts/etapa-5-execucao-historicos.md). Autorizada em 18/12/2026; implementada em 18/12/2026 somente com Supabase local e dados fictícios. **Não está concluída/aprovada:** a pendência P-09 continua aberta e a conclusão de OS com `requires_safety = true` fica bloqueada até sua aprovação.

Implementado:
- Migration nova `20261218133843_etapa5_execution_history.sql` (migrations anteriores não editadas).
- `work_orders`: diagnóstico, observações, motivo de pausa, dados de reabertura e contador de conclusões; trigger de guarda das transições (`aberta→em_andamento→pausada⇄em_andamento→concluida`, `concluida→em_andamento` só por gestor, cancelamento só por gestor). Eventos `iniciada`, `pausada`, `retomada`, `concluida`, `reaberta`.
- `work_order_completions`: relatório de conclusão imutável por ciclo (resumo 10–4000 caracteres); reabertura preserva ciclos anteriores.
- `work_order_participants`: inclusão automática por ação (iniciar, pausar, retomar, salvar execução, material, foto, concluir) e manual por gestor/participante, somente pessoas ativas do setor da OS ou gestores.
- `work_order_materials`: registro informativo (sem estoque), quantidade > 0 e unidade.
- `work_order_photos` + bucket privado `os-fotos` (5 MB; JPEG/PNG/WebP): reserva `pending` com `FOR UPDATE` na OS, máximo 10 fotos (prontas + reservas válidas de 30 min), upload só no caminho reservado, sem UPDATE/upsert, confirmação valida tamanho/MIME do objeto, leitura por URL assinada, remoção lógica.
- RPCs (SECURITY INVOKER → implementação privada): `wo_start`, `wo_pause`, `wo_resume`, `wo_complete`, `wo_reopen`, `wo_save_execution`, `wo_participant_candidates`, `wo_add_participant`, `wo_add_material`, `wo_photo_reserve`, `wo_photo_confirm`, `wo_photo_remove`, `wo_individual_history`, `wo_count_concluded_today` (data civil America/Sao_Paulo). Controle de versão otimista em todas as escritas.
- Frontend integrado às telas existentes: barra de ações no detalhe, folhas de pausa/conclusão/reabertura/cancelamento, painéis de execução, relatórios, participantes, materiais e fotos (câmera/galeria por `input file`, sem upload offline e sem cache de fotos no Service Worker), histórico individual real em "Meu perfil" (gestor escolhe a pessoa) e "Concluídas hoje" no início do gestor.
- P-09: conclusão de OS com `requires_safety` bloqueada no banco (`safety_checklist_pending`) e na interface (aviso fixo + envio desabilitado). Nenhuma pergunta ou tela de checklist foi criada.

### Testes executados (Supabase local, dados fictícios)
- `supabase db reset` limpo + `supabase test db`: 5 arquivos, **212 testes pgTAP** aprovados (80 novos em `05_execution.test.sql`).
- `scripts/test-photo-storage.mjs` (HTTP real contra Storage/REST locais): 31/31 — isolamento por setor, anônimo e URL pública negados, upsert negado, upload fora da reserva negado, MIME/tamanho inválidos negados no bucket e no banco, limite de 10 fotos, permissões de remoção.
- `scripts/test-wo-execution-concurrency.sh`: conclusão concorrente gera um único relatório/evento; 15 reservas simultâneas resultam em no máximo 10 fotos.
- `scripts/test-wo-concurrency.sh 60` (regressão da Etapa 4): aprovado.
- `supabase db lint`: sem achados em `public` e `private` (único erro é interno do esquema `extensions` do Supabase).
- E2E no navegador (usuários fictícios locais, removidos com `db reset`): gestor abre OS (desktop) → funcionário no celular 375 px inicia, salva diagnóstico/observações, envia foto pela galeria, registra material, pausa com motivo, retoma e conclui com resumo → OS no histórico individual → gestor vê "Concluídas hoje", reabre com motivo → OS com `requires_safety` exibe bloqueio P-09 → lista geral com filtro de status.
- `npm run typecheck`, `oxlint` e `npm run build`: aprovados (aviso existente de chunk > 500 kB).

### Pendências e riscos
- **P-09 aberta:** conteúdo do checklist e regra final de conclusão segura não definidos; OS com `requires_safety` não podem ser concluídas.
- Gestor ainda pode desmarcar `requires_safety` via `wo_update` (comportamento da Etapa 4); revisar junto com P-09.
- Reservas de foto expiradas viram `removed` logicamente, mas o objeto órfão no Storage só é apagado por rotina com `service_role` + API de Storage (não agendada).
- Se a exclusão do objeto falhar após a remoção lógica, o arquivo permanece inacessível (sem política de leitura), mas ocupa espaço.
- Diagnóstico e observações são mantidos na reabertura (editáveis no novo ciclo); relatórios anteriores ficam imutáveis.
- Tela de usuários continua sem integração com `admin-users` (fora do escopo).

**Fora da Etapa 5 (não iniciado):** Etapa 6, checklist de segurança, notificações, Realtime, offline/sincronização, estoque, projeto remoto, hospedagem, SMTP e deploy.

## Regras permanentes
- Confirmar e sincronizar o repositório antes de trabalhar.
- Ler `CLAUDE.md`, este estado e somente os documentos necessários.
- Seguir `docs/15-economia-de-tokens.md`.
- Não criar projeto remoto, publicar, usar dados reais ou fazer deploy sem autorização explícita.
- Uma etapa por sessão; parar para aprovação antes de avançar.
