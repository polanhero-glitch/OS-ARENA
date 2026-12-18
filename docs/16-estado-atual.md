# Estado atual — OS ARENA

**Atualizado:** 18/12/2026  
**Versão do plano:** 2.0  
**Etapa atual:** Etapas 0–4 aprovadas; Etapa 5 autorizada em 18/12/2026, implementação ainda não iniciada.  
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
- Histórico individual e "Concluídas hoje" dependem da Etapa 5.
- `npm audit`: 4 alertas moderados (`minimatch` via `workbox-build`); a única correção é `--force` com quebra de `vite-plugin-pwa` — não aplicada.
- CORS a revalidar em ambiente hospedado.

**Fora da Etapa 4 (não iniciado):** iniciar/pausar/retomar/concluir, diagnóstico, fotos/Storage, materiais, participantes, histórico individual, notificações, Realtime e offline — Etapa 5+.

## Etapa 5 — autorizada, ainda não iniciada
Prompt: [`prompts/etapa-5-execucao-historicos.md`](../prompts/etapa-5-execucao-historicos.md). Escopo: transições operacionais, relatórios de execução, participantes, materiais, fotos privadas e históricos. **Autorização explícita concedida pelo usuário em 18/12/2026.** A implementação pode começar após sincronização da `main`, respeitando o gate P-09. A pendência P-09 (aprovação do checklist de segurança) permanece aberta e é um gate de aceite; a proposta não pode ser tratada como decisão aprovada.

## Regras permanentes
- Confirmar e sincronizar o repositório antes de trabalhar.
- Ler `CLAUDE.md`, este estado e somente os documentos necessários.
- Seguir `docs/15-economia-de-tokens.md`.
- Não criar projeto remoto, publicar, usar dados reais ou fazer deploy sem autorização explícita.
- Uma etapa por sessão; parar para aprovação antes de avançar.
