> **Atualização operacional vigente (19/12/2026):** correção do achado do PT-07 — **Sair** disponível no layout de celular para gestor e funcionário (botão em **Meu perfil**, visível abaixo de 1024 px, reutilizando o `signOut()` existente; gestor segue com Sair também em **Mais**). Novo `e2e/logout.spec.ts` (gestor e funcionário, telas estreita, de tablet e larga). E2E local 32/32; oxlint, typecheck e build OK. Pendente para G2: conclusão do PT-08. G2 **não** declarado aprovado. Evidências em `docs/19-homologacao.md` §17.
>
> **Atualização operacional vigente (19/12/2026):** smoke autenticado de OS/Storage (PT-07) **concluído** na homologação, só com dados fictícios. Primeiro login e troca obrigatória de senha de `funcionario.alfa` e `funcionario.beta`; cada um executou, registrou diagnóstico, material, foto (envio, visualização e remoção) e concluiu a OS do próprio setor, sem ver nem alterar a do outro (app, REST e Storage). OS criadas: `OS-2026-0001` (Setor Alfa) e `OS-2026-0002` (Setor Beta), ambas **concluídas**. Bucket `os-fotos` vazio ao final. Observação: no layout de celular o funcionário não tinha botão "Sair" (corrigido depois; ver §17). Pendente para G2: conclusão do PT-08. G2 **não** declarado aprovado. Evidências em `docs/19-homologacao.md` §16.
>
> **Atualização operacional vigente (19/12/2026):** contas fictícias de funcionários (PT-06) **concluído**. Tela Usuários integrada à Edge Function `admin-users` (criar, editar nome/setor, desativar, reativar, nova senha temporária; senha mostrada uma única vez). Testes locais: E2E 27/27, incluindo 7 de usuários; pgTAP 240/240; Deno 21/21. Na homologação, pela própria interface: `funcionario.alfa@os-arena.test` (Setor Alfa) e `funcionario.beta@os-arena.test` (Setor Beta), com troca de senha pendente. Senhas fora do Git. Pendentes para G2: PT-07 e conclusão do PT-08. Evidências em `docs/19-homologacao.md` §15.
>
> **Atualização operacional vigente (19/12/2026):** backup/restauração (PT-08) **parcial**. Dump do PostgreSQL da homologação via CLI (somente leitura) e Storage (`os-fotos` vazio) guardados fora do Git em `C:\Backups\OS-ARENA\homologacao\20261219\` com SHA-256. Restauração em Supabase local descartável: schema, RLS, 64 funções, policies, ACLs (89/89), migrations e registros equivalentes à origem. O procedimento exige `supabase_admin` e normalização de ACL (`scripts/restore-acl-reset.sql`), sem a qual a cópia ficaria mais permissiva. Pendentes: destino externo seguro/retenção aprovados pelo proprietário e repetição com objetos no Storage. Pendentes para G2: PT-06, PT-07 e conclusão do PT-08. Evidências em `docs/19-homologacao.md` §14.
>
> **Atualização operacional vigente (19/12/2026):** isolamento RLS entre setores (PT-04) validado em Supabase local descartável (Docker, mesmas 5 migrations + seed): gestor e 2 funcionários fictícios de setores diferentes, 2 OS, 56/56 verificações aprovadas e pgTAP 240/240. Banco local resetado ao final; homologação remota não tocada. Pendentes para G2: PT-06, PT-07 e PT-08. Evidências em `docs/19-homologacao.md` §13.
>
> **Atualização operacional vigente (19/12/2026):** CORS da Edge Function `admin-users` validado em navegador real (Playwright + Chrome): a origem do Pages passa no preflight e o POST é enviado; a origem local não autorizada é bloqueada pelo navegador. PT-05 concluído; PT-04 (isolamento RLS) segue pendente. Evidências em `docs/19-homologacao.md` §12.
>
> **Atualização operacional vigente (19/12/2026):** histórico remoto de migrations reconciliado sem reexecutar SQL: as 5 versões remotas agora são iguais aos prefixos dos arquivos; `migration list` alinhado; `db push --dry-run` sem pendências; schema e dados inalterados. PT-02 concluído. Evidências em `docs/19-homologacao.md` §11.
>
> **Atualização operacional vigente (18/12/2026):** G1 configurou a homologação Free. Seed fictício e gestor de teste criados; login, troca obrigatória, logout e rota informativa de recuperação de senha verificados. G2 continua bloqueado: faltam contas fictícias de funcionário, prova CORS, smoke de OS/Storage com contas de teste e backup/restauração. Consulte `docs/19-homologacao.md`.  
>
> **Atualização operacional vigente (18/12/2026):** G1 configurou a homologação Free. O seed fictício e um gestor de teste foram criados; login, rota de troca obrigatória e logout passaram. G2 **não** está liberado: faltam contas fictícias por setor, prova de CORS, smoke de dados autenticado e backup/restauração. Consulte `docs/19-homologacao.md`.  
>
> **Estado operacional vigente (18/12/2026):** a Etapa 6 está aprovada/publicada. A Etapa 7 está em execução; G1 autorizou a criação do ambiente gratuito de homologação e os ajustes de Auth/CORS já foram aplicados. O G2 continua bloqueado até conclusão das verificações PT-01..PT-08. Consulte `docs/19-homologacao.md` e `docs/20-matriz-aparelhos.md` para os detalhes atuais.  
> 
# Estado atual — OS ARENA

**Atualizado:** 19/12/2026 (America/Sao_Paulo)  
**Versão do plano:** 2.0  
**Etapa atual:** Etapas 0–6 aprovadas; Etapa 7 — homologação/pré-piloto em execução. G1 configurado; seed fictício e um primeiro gestor de teste criados; login, troca obrigatória e logout validados. PT-02 (histórico de migrations), PT-05 (CORS), PT-04 (isolamento RLS, em banco local descartável) e PT-06 (contas fictícias de funcionários pela interface) concluídos em 19/12/2026; PT-08 (backup/restauração) parcial, porque falta destino externo seguro e teste com objetos no Storage. PT-07 (smoke autenticado de OS/Storage) concluído em 19/12/2026. G2 continua bloqueado: falta a conclusão do PT-08 e a avaliação do proprietário. G3/G4 não aprovados nem autorizados.  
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
- O repositório permanece público por decisão do proprietário (decisão tomada, não pendente). Isso não autoriza publicar dados sensíveis: nunca versionar segredos, credenciais, chaves/tokens, dados reais de funcionários, fotos operacionais ou senhas temporárias.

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

## Etapa 5 — aprovada em 18/12/2026
Commit final: [`c86405b`](https://github.com/polanhero-glitch/OS-ARENA/commit/c86405b6b85274d4e00fd69408fb4ce1bf074dcd), confirmado na `main` e sincronizado com `origin/main`. Aprovação baseada no relatório da sessão de implementação, evidências/testes apresentados e confirmação do commit publicado; não equivale a auditoria independente linha a linha de todo o repositório.
Prompt: [`prompts/etapa-5-execucao-historicos.md`](../prompts/etapa-5-execucao-historicos.md). Implementada somente com Supabase local e dados fictícios. A decisão D-017 excluiu checklist/formulário/registro de segurança da V1; P-09 resolvida como não aplicável.  Em 18/12/2026 o usuário decidiu que checklist/formulário/registro de segurança não fazem parte da V1 (D-017; P-09 resolvida como não aplicável). O ajuste final foi aplicado no mesmo dia: campo `requires_safety`, bloqueio `safety_checklist_pending`, trava `safety_requirement_locked` e controles de interface removidos, sem mecanismo substituto.

Implementado:
- Migration nova `20261218133843_etapa5_execution_history.sql` (migrations anteriores não editadas).
- `work_orders`: diagnóstico, observações, motivo de pausa, dados de reabertura e contador de conclusões; trigger de guarda das transições (`aberta→em_andamento→pausada⇄em_andamento→concluida`, `concluida→em_andamento` só por gestor, cancelamento só por gestor). Eventos `iniciada`, `pausada`, `retomada`, `concluida`, `reaberta`.
- `work_order_completions`: relatório de conclusão imutável por ciclo (resumo 10–4000 caracteres); reabertura preserva ciclos anteriores.
- `work_order_participants`: inclusão automática por ação (iniciar, pausar, retomar, salvar execução, material, foto, concluir) e manual por gestor/participante, somente pessoas ativas do setor da OS ou gestores.
- `work_order_materials`: registro informativo (sem estoque), quantidade > 0 e unidade.
- `work_order_photos` + bucket privado `os-fotos` (5 MB; JPEG/PNG/WebP): reserva `pending` com `FOR UPDATE` na OS, máximo 10 fotos (prontas + reservas válidas de 30 min), upload só no caminho reservado, sem UPDATE/upsert, confirmação valida tamanho/MIME do objeto, leitura por URL assinada, remoção lógica.
- RPCs (SECURITY INVOKER → implementação privada): `wo_start`, `wo_pause`, `wo_resume`, `wo_complete`, `wo_reopen`, `wo_save_execution`, `wo_participant_candidates`, `wo_add_participant`, `wo_add_material`, `wo_photo_reserve`, `wo_photo_confirm`, `wo_photo_remove`, `wo_individual_history`, `wo_count_concluded_today` (data civil America/Sao_Paulo). Controle de versão otimista em todas as escritas.
- Frontend integrado às telas existentes: barra de ações no detalhe, folhas de pausa/conclusão/reabertura/cancelamento, painéis de execução, relatórios, participantes, materiais e fotos (câmera/galeria por `input file`, sem upload offline e sem cache de fotos no Service Worker), histórico individual real em "Meu perfil" (gestor escolhe a pessoa) e "Concluídas hoje" no início do gestor.
- Decisão D-017 (18/12/2026, resolve P-09): checklist e registro de segurança não fazem parte da V1. Não criar perguntas, tela ou formulário.
- Ajuste final D-017: migration nova `20261218144951_d017_remove_requires_safety.sql` reverte a trava provisória da migration `20261218142933_p09_lock_requires_safety.sql` (remove trigger `work_orders_lock_requires_safety` e sua função), retira as verificações `safety_checklist_pending` da guarda de transições, apaga a coluna `requires_safety` e recria `wo_create`/`wo_update` (pública SECURITY INVOKER + privada SECURITY DEFINER) sem `p_requires_safety`, mantendo REVOKE de `public`/`anon` e GRANT a `authenticated`. Migrations antigas não editadas. Frontend sem caixa, avisos, mensagens de erro, tipos ou dados de demonstração de segurança.
- Rotina manual de limpeza de fotos `scripts/cleanup-photo-storage.mjs` (somente Supabase local, simulação por padrão, `--apply` para executar): expira reservas pendentes vencidas e apaga pela Storage API apenas objetos cujo metadado está `removed`; não toca fotos `ready`, reservas válidas nem linhas de metadados. Não é agendada.

### Testes executados (Supabase local, dados fictícios)
- `supabase db reset` limpo + `supabase test db`: 6 arquivos, **240 testes pgTAP** aprovados após o ajuste D-017 (64 em `04_work_orders.test.sql`; 80 em `05_execution.test.sql`; 28 em `06_no_safety_checklist.test.sql`, que substitui `06_safety_lock.test.sql` e confirma ausência de coluna, parâmetros, trigger e função legados, criação/edição/conclusão/reabertura sem bloqueio e permissões das RPCs recriadas).
- `scripts/test-photo-storage.mjs` (HTTP real contra Storage/REST locais): 31/31 — isolamento por setor, anônimo e URL pública negados, upsert negado, upload fora da reserva negado, MIME/tamanho inválidos negados no bucket e no banco, limite de 10 fotos, permissões de remoção.
- `scripts/test-wo-execution-concurrency.sh`: conclusão concorrente gera um único relatório/evento; 15 reservas simultâneas resultam em no máximo 10 fotos.
- `scripts/test-wo-concurrency.sh 60` (regressão da Etapa 4): aprovado.
- `supabase db lint`: sem achados em `public` e `private` (único erro é interno do esquema `extensions` do Supabase).
- E2E no navegador (usuários fictícios locais, removidos com `db reset`): gestor abre OS (desktop) → funcionário no celular 375 px inicia, salva diagnóstico/observações, envia foto pela galeria, registra material, pausa com motivo, retoma e conclui com resumo → OS no histórico individual → gestor vê "Concluídas hoje", reabre com motivo → lista geral com filtro de status. Após o ajuste D-017, novo E2E local: gestor abre e edita OS sem campo de segurança → funcionário inicia, pausa com motivo, retoma e conclui com relatório sem bloqueio → gestor reabre com motivo; histórico completo.
- `scripts/cleanup-photo-storage.mjs`: com reserva vencida e foto removida simuladas, a simulação listou sem alterar; `--apply` expirou a reserva, apagou os 2 objetos órfãos e manteve os 8 objetos `ready`.
- `npm run typecheck`, `oxlint` e `npm run build`: aprovados após o ajuste D-017 (aviso existente de chunk > 500 kB). Scripts de Storage (31/31) e de concorrência e `db lint` também repetidos com sucesso.

### Pendências e riscos
- **P-09 resolvida por D-017:** checklist e registro de segurança excluídos da V1; legado removido do banco, da API e da interface. Nenhuma OS fica impedida de concluir por esse recurso.
- Reservas de foto expiradas e objetos de fotos removidas continuam pendentes de limpeza automática: a rotina `scripts/cleanup-photo-storage.mjs` existe, mas é manual e só local. Agendar (ex.: Edge Function/cron) exige ambiente hospedado e decisão própria; não foi criado serviço externo nem projeto remoto.
- Até a limpeza rodar, o objeto órfão permanece inacessível (sem política de leitura), mas ocupa espaço.
- Diagnóstico e observações são mantidos na reabertura (editáveis no novo ciclo); relatórios anteriores ficam imutáveis.
- Tela de usuários continua sem integração com `admin-users` (fora do escopo).
- `npm audit`: 4 alertas moderados (minimatch via workbox-build), sem correção aplicada.
- CORS precisa ser revalidado quando houver ambiente hospedado.

**Etapa 6 — PWA, qualidade e preparação para piloto (concluída, aprovada e publicada):** escopo de [`prompts/etapa-6-pwa-qualidade-piloto.md`](../prompts/etapa-6-pwa-qualidade-piloto.md), somente local.
- PWA online-first mantido: precache apenas do shell (sem duplicatas; 27 entradas), nenhum cache de dados Supabase, manifest com `id`, ícones 192/512/maskable. Aviso de nova versão global, acessível (`role=status`), com "Atualizar agora"/"Depois" e alerta para salvar o formulário antes.
- Conectividade: login e troca de senha offline mostram faixa e erro claro em vez de falha genérica; gravações seguem bloqueadas offline; erro de API exibe "Tentar de novo". Sem fila offline (fora da V1).
- Acessibilidade: ids únicos nos títulos de `Sheet` (`useId`), marca com `translate="no"`.
- Camada E2E Playwright (`@playwright/test` 1.66.1, Chrome instalado, sem download de navegador): `npm run test:e2e` (exige Supabase local; `--no-build` pula o build). Usuários fictícios criados em tempo de teste, sem credenciais no Git. 20 cenários: autenticação/troca obrigatória de senha/bloqueio de telas de gestor, fluxo gestor→funcionário→reabertura, isolamento por setor, offline, falha de API, manifest/SW/cache, atualização do SW, recuperação de tela lazy indisponível após nova versão e responsividade 360/375/390/768/1280 sem overflow horizontal.
- Evidências (após `db reset`): E2E 18/18 (revisão final: 20/20 com o novo cenário); pgTAP 240; Storage HTTP 31/31; concorrência de códigos (60 únicos) e de execução; `db lint` sem achados em `public`/`private`; typecheck, oxlint, `npm ci` e build aprovados; varredura sem segredos em `dist`/`src`/`e2e`/`scripts`.
- Revisão final (18/12/2026, `/code-review` + `/security-review` sobre o diff da Etapa 6; revisão assistida, não é pentest nem auditoria independente):
  - Code review: 1 achado relevante corrigido — após atualização do SW, uma aba antiga podia pedir um arquivo de tela (rota lazy) que não existe mais e cair na tela de erro padrão do roteador. Correção em `src/app/router.tsx`: recarrega uma única vez (marcador em `sessionStorage`) e, se persistir, mostra "Não foi possível abrir esta tela" com "Recarregar" (`errorElement` nas rotas). Coberto por `e2e/chunk-reload.spec.ts` (2 cenários).
  - Security review: nenhuma vulnerabilidade alta/média confirmada no diff. Chaves privilegiadas só no ambiente da Edge Function e dos scripts locais (frontend expõe apenas `VITE_*`); cache do SW só com o shell (sem dados/fotos do Supabase); sem `dangerouslySetInnerHTML`/logs sensíveis; SQL do setup E2E só com constantes de teste. Risco condicional pré-existente: CORS de `admin-users` (padrão localhost) deve ser restrito ao domínio real em P-14. Recomendação futura: acompanhar os 4 alertas moderados do `npm audit`.
- Riscos aceitos/documentados: `npm audit` com 4 alertas moderados em `glob/minimatch` via `workbox-build` (somente build; correção exigiria `--force` com quebra); bundle principal ~572 kB (168 kB gzip) quando configurado com Supabase, por causa do `supabase-js` (rotas já são lazy). Uma falha intermitente de carregamento em `/os/nova` não se repetiu em 4 repetições (atribuída ao Supabase local).
- Etapa 7: infraestrutura de homologação agora existe. Pendências antes de G2/G3: teste remoto de isolamento por setor com contas fictícias; criação segura do primeiro gestor e das contas fictícias; smoke test autenticado; backup/restauração em ambiente descartável; decisões de suporte e retenção; execução da matriz Android/iOS. Detalhes em `docs/19-homologacao.md` e `docs/20-matriz-aparelhos.md`. Piloto com usuários reais, projeto Supabase remoto, hospedagem, domínio, SMTP, produção e deploy exigem autorização específica.

**Fora da Etapa 5:** notificações, Realtime, offline/sincronização e estoque permanecem fora do escopo V1. Checklist/registro de segurança foi explicitamente excluído da V1.

## Regras permanentes
- Confirmar e sincronizar o repositório antes de trabalhar.
- Ler `CLAUDE.md`, este estado e somente os documentos necessários.
- Seguir `docs/15-economia-de-tokens.md`.
- Projeto remoto e deploy de homologação foram autorizados em G1; não criar recursos pagos, usar dados reais, iniciar piloto ou publicar produção sem autorização específica.
- Uma etapa por sessão; parar para aprovação antes de avançar.


## Etapa 7 — atualização operacional
- Projeto remoto permanece apenas homologação; nenhuma conta real, OS real ou foto real inserida.
- Um único gestor fictício: `gestor.homologacao@os-arena.test`; Auth UUID `14d60c74-2a0e-4e75-9a74-9a738af6cef9`. A senha temporária foi entregue em conversa e não está no Git. Primeiro login comprovou redirecionamento para `/trocar-senha`; sessão encerrada por logout sem alterar senha.
- Catálogos fictícios no remoto: 4 setores, 5 categorias, 5 locais.
- Contagem atual após seed e gestor: 1 auth user, 1 profile, 0 work orders, 0 events e 0 objects em `os-fotos`.
- CORS da `admin-users` validado em 19/12/2026 (Chrome real via Playwright): origem do Pages aceita no preflight; `http://localhost:4173` bloqueada pelo navegador. PT-05 concluído (`docs/19-homologacao.md` §12).
- Supabase Free não tem backups automáticos. Backup manual via CLI e restauração em ambiente local descartável validados em 19/12/2026 (PT-08 parcial; ver `docs/19-homologacao.md` §14).
- Histórico remoto de migrations reconciliado em 19/12/2026 (versões = prefixos dos arquivos; dry-run sem pendências). `db push` real continua dependendo de autorização da etapa e de `--dry-run` prévio.
- G2, G3 e G4 permanecem bloqueados/não autorizados. A matriz física continua inteira como Não executado.


## Recuperação de senha — smoke test
- `/login` contém o link `Esqueci minha senha`, que abre `/esqueci-senha`.
- A tela explica que o funcionário deve solicitar ao gestor uma nova senha temporária e que o primeiro acesso exigirá troca.
- Informa explicitamente que o OS ARENA não envia e-mails de recuperação nesta versão.
- Teste realizado sem digitar ou enviar dados; resultado registrado em `docs/19-homologacao.md`.
