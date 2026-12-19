# 19 — Homologação: ambiente e runbook

**Atualizado:** 19/12/2026 (America/Sao_Paulo)  
**Projeto:** OS ARENA — homologação exclusiva  
**Estado:** ambiente gratuito configurado; primeiro gestor fictício criado e login obrigatório validado. G2 continua bloqueado por testes remotos pendentes e backup/restauração. Histórico de migrations reconciliado em 19/12/2026 (PT-02 concluído; §11). CORS da `admin-users` validado em navegador real em 19/12/2026 (PT-05 concluído; §12). Isolamento RLS entre setores validado em banco Supabase local descartável em 19/12/2026 (PT-04 concluído; §13). Smoke autenticado de OS/Storage com funcionários fictícios concluído em 19/12/2026 (PT-07; §16).

## 1. Separação de ambientes e gates

Este ambiente é exclusivamente de **homologação**. Não é produção e não deve receber nomes, contas, ordens de serviço, fotos ou outros dados reais da equipe.

- G1: autorizado pelo proprietário para criar e configurar o ambiente gratuito de homologação.
- G2: **não liberado**. PT-01 a PT-08 precisam de evidências suficientes antes dos testes físicos.
- G3: não aprovado; depende da revisão do proprietário sobre homologação e testes.
- G4: não autorizado; piloto exige autorização expressa separada.
- Produção e deploy de produção: fora do escopo da Etapa 7 e sem autorização.

A aprovação da especificação da Etapa 7 e a autorização de G1 não autorizam G2, G3 ou G4 automaticamente.

## 2. Infraestrutura configurada

### 2.1 Frontend — Cloudflare Pages

| Item | Configuração verificada |
|---|---|
| Projeto | `os-arena-homologacao` |
| Plano | Free |
| Repositório | `polanhero-glitch/OS-ARENA` |
| Branch de produção do Pages | `main` |
| Deploy automático | Ativo |
| URL HTTPS | `https://os-arena-homologacao.pages.dev` |
| Build command | `npm run build` |
| Build output | `dist` |
| Commit implantado verificado | `d28f910df398b41949c72f68e67442e4459a464b` |
| Resultado observado | Deploy Production com sucesso |

Variáveis de produção verificadas no painel (valores omitidos):
- `VITE_SUPABASE_URL`: presente.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: presente.
- `VITE_DEMO_MODE`: presente e igual a `false`.
- `NODE_VERSION`: `22.12.0`.

As variáveis `VITE_*` são incorporadas no build e, por definição, não são segredos. Não registrar o valor da chave publicável neste documento. Chaves secretas e `service_role` nunca podem entrar no frontend.

### 2.2 Backend — Supabase

| Item | Configuração verificada |
|---|---|
| Projeto | `os-arena-homologacao` |
| Projeto ref | `obgeyxzlixdaoqvageaw` |
| Plano | Free |
| Região | `sa-east-1` (São Paulo) |
| Estado ao verificar | `ACTIVE_HEALTHY` |
| PostgreSQL | 17.12.0.010 |
| Edge Function | `admin-users` ativa |
| JWT da função | `verify_jwt=true` |

O projeto é exclusivo de homologação. O rótulo `main (PRODUCTION)` exibido no painel Supabase identifica o branch principal interno do projeto; não transforma este projeto de homologação em produção do OS ARENA.

### 2.3 Migrations aplicadas

Cinco migrations constam no histórico remoto, na ordem abaixo. Desde a reconciliação de 19/12/2026 (§11), a versão registrada é igual ao prefixo do arquivo em `supabase/migrations/`.

| Versão registrada (atual) | Versão anterior (até 19/12/2026) | Migration do repositório |
|---|---|---|
| `20261218030856` | `20261219021134` | `20261218030856_auth_profiles_sectors` |
| `20261218125222` | `20261219021137` | `20261218125222_etapa4_work_orders_core` |
| `20261218133843` | `20261219021142` | `20261218133843_etapa5_execution_history` |
| `20261218142933` | `20261219021145` | `20261218142933_p09_lock_requires_safety` |
| `20261218144951` | `20261219021149` | `20261218144951_d017_remove_requires_safety` |

As migrations antigas foram preservadas; a decisão D-017 remove o recurso de checklist/segurança da V1 por migration posterior.

## 3. Auth e CORS — configurações aplicadas

As três mudanças abaixo foram salvas no painel e confirmadas após recarregar as páginas, em 18/12/2026 (hora local; registros de painel podem aparecer em UTC).

### 3.1 Auth — Sign In / Providers

| Configuração | Valor atual |
|---|---|
| Allow new users to sign up | **OFF** |
| Email provider | ON |
| Confirm email | ON |
| Allow manual linking | OFF |
| Allow anonymous sign-ins | OFF |
| Outros provedores | OFF |

Não há cadastro público. O fluxo de criação de usuários permanece restrito à Edge Function administrativa, por gestor autorizado. A função cria o usuário com e-mail confirmado e senha temporária, conforme a implementação existente.

### 3.2 Auth — URL Configuration

- Site URL: `https://os-arena-homologacao.pages.dev`
- Única Redirect URL: `https://os-arena-homologacao.pages.dev/**`
- Não manter `localhost`, origens curinga ou domínios não aprovados nessa configuração.

### 3.3 Edge Function — CORS

- Função: `admin-users`.
- `verify_jwt=true` permanece habilitado.
- Segredo customizado `ADMIN_USERS_ALLOWED_ORIGINS` foi criado no Supabase.
- Valor configurado: somente `https://os-arena-homologacao.pages.dev`.
- Não há localhost, curinga ou outras origens na lista.

**Segurança do Git:** o nome da variável e a origem permitida podem ser documentados; o valor de qualquer outra variável secreta, chave de API, senha ou token nunca deve entrar no repositório. O painel armazena Secrets criptografados. Não copiar hash/digest de segredo para documentação.

O código `admin-users/index.ts` lê `ADMIN_USERS_ALLOWED_ORIGINS` em runtime e usa localhost como fallback quando a variável não existe. A variável agora existe no ambiente remoto. A documentação oficial do Supabase informa que Secrets novos ficam disponíveis às Edge Functions sem redeploy: https://supabase.com/docs/guides/functions/secrets.

**Teste executado em 19/12/2026:** preflight aceito para a origem do Pages e bloqueado para origem local não autorizada, em Chrome real via Playwright. Evidências na §12.

## 4. Matriz de prontidão G2 (PT-01 a PT-08)

| ID | Critério | Estado em 18/12/2026 | Evidência / próxima ação |
|---|---|---|---|
| PT-01 | Hospedagem HTTPS e acesso ao app | **Concluído** | Pages online em HTTPS; deploy Production bem-sucedido e URL verificada. |
| PT-02 | Migrations e versão do banco | **Concluído (19/12/2026)** | Cinco migrations aplicadas; histórico remoto reconciliado com os prefixos dos arquivos via `migration repair` (só histórico, nenhum SQL reexecutado). `migration list` alinhado e `db push --dry-run` = “Remote database is up to date”. Ver §11. |
| PT-03 | Auth e cadastro público desligado | **Concluído** | Signup OFF; Email ON; Site URL e única Redirect URL no Pages. |
| PT-04 | RLS e isolamento por setor | **Concluído (19/12/2026)** | Executado em Supabase **local descartável** (Docker) com as mesmas 5 migrations e o seed do repositório, por decisão do proprietário (opção 3). Gestor + 2 funcionários fictícios (Setor Alfa e Setor Beta, criados pela `admin-users`) e 2 OS: 56/56 verificações aprovadas (leitura e execução permitidas no próprio setor, bloqueadas no outro; gestor lê e atua nos dois). pgTAP 240/240. Banco local resetado ao final; homologação remota não tocada. Ver §13. No remoto já estavam revisados: RLS nas 12 tabelas, schema `private` fora do Data API, grants/policies e bucket privado. |
| PT-05 | CORS restrito | **Concluído (19/12/2026)** | Chrome real via Playwright: origem do Pages → preflight 204 com `Access-Control-Allow-Origin` exato e POST enviado; `http://localhost:4173` → preflight sem `Access-Control-Allow-Origin` e POST bloqueado pelo navegador. Ver §12. |
| PT-06 | Contas de teste fictícias | **Concluído (19/12/2026)** | Tela Usuários integrada à `admin-users`. Dois funcionários fictícios criados pela interface do app na homologação: um no Setor Alfa, outro no Setor Beta, com troca de senha obrigatória pendente. Detalhes em §15. |
| PT-07 | Build e smoke test | **Concluído** | Build/deploy e variáveis confirmados; primeiro login e troca obrigatória dos 2 funcionários; execução, materiais, conclusão, foto (envio/visualização/remoção) e isolamento entre setores pelo app e via REST/Storage; bucket limpo (§16). Observação 1 (funcionário sem "Sair" no celular) corrigida depois (§17). |
| PT-08 | Backup e restauração em ambiente descartável | **Parcial** | Dump via CLI e Storage (bucket vazio) restaurados em Supabase local descartável; schema, RLS, funções, ACLs (89/89) e registros equivalentes (§14). Pendente: destino externo seguro/retenção aprovados e repetição com objetos no Storage. |

**G2 não está liberado.** PT-02 (§11), PT-05 (§12), PT-04 (§13), PT-06 (§15) e PT-07 (§16) foram concluídos em 19/12/2026; PT-08 (§14) está parcial (falta destino externo seguro e teste com objetos no Storage). A aprovação de G2 depende da avaliação do proprietário. Mesmo depois de G2, os testes físicos dependem dos aparelhos disponibilizados pelo proprietário.

## 5. Verificações de segurança do Supabase

A verificação de segurança foi concluída pelo painel de issues do projeto:
- Achados críticos: nenhum.
- Achados de alerta: nenhum.
- Dois achados informativos `rls_enabled_no_policy` no schema `private`: tabelas `private.pending_password_resets` e `private.work_order_counters`.

Esses achados informativos não devem ser silenciados adicionando policies permissivas. Revisar se o acesso pretendido continua restrito ao backend e confirmar a exposição do schema privado antes da aprovação G3.

## 6. Primeiro gestor e contas fictícias

### Primeiro gestor fictício — criado e verificado
- E-mail de teste reservado: `gestor.homologacao@os-arena.test`.
- Auth UUID: `14d60c74-2a0e-4e75-9a74-9a738af6cef9`.
- Perfil `gestor`, ativo, sem setor e com `must_change_password=true`.
- Conta confirmada no Auth sem envio de e-mail (`confirmation_sent_at` nulo).
- Provisionamento executado no contexto administrativo controlado pela RPC `public.bootstrap_first_manager`; a função não é executável por `anon` nem `authenticated`. Nenhum endpoint público de bootstrap foi criado.
- Smoke test no frontend: credenciais aceitas; redirecionamento para `/trocar-senha`; tela apresentou requisitos de senha de 10+ caracteres com letras/números; botão Sair encerrou sessão. Senha não foi alterada e não está neste repositório.
- Credencial temporária foi entregue separadamente ao proprietário nesta conversa; não versionar a senha.

### Funcionários de teste
- Criados em 19/12/2026 pela tela Usuários do app (PT-06, §15): `funcionario.alfa@os-arena.test` (Setor Alfa) e `funcionario.beta@os-arena.test` (Setor Beta), perfil `funcionario`, ativos, com troca de senha obrigatória pendente.
- As senhas temporárias foram mostradas só na tela e anotadas pelo proprietário; não estão neste repositório.
- Novos usuários devem continuar sendo criados pela tela (Edge Function `admin-users`). Não contornar isso com SQL manual em `auth.users`.
- `scripts/bootstrap-first-manager.mjs` continua sendo local-only; não executar contra remoto.

## 7. Backup, suporte e reversão

### Backup/restauração
1. Definir onde guardar backup e retenção fora do GitHub.
2. Obter dump lógico do PostgreSQL e exportação separada dos objetos do bucket privado `os-fotos`.
3. Não presumir que backup do banco inclui Storage.
4. Restaurar em projeto/ambiente descartável, nunca sobre dados a preservar.
5. Verificar estrutura, contagens de OS/eventos/fotos, login de conta fictícia e abertura de foto.
6. Registrar data, ambiente descartável e resultado sem dados pessoais ou segredos.

O plano Free não inclui backups automáticos de projeto nem PITR, então o backup é manual (Supabase CLI `db dump` + exportação separada do Storage). O primeiro backup e a restauração em ambiente descartável foram executados em 19/12/2026; o procedimento, os resultados e as pendências estão em §14. O backup fica fora do Git, em disco local; ainda falta definir um destino externo seguro.

### Suporte
Definir canal único, responsável e horário/prazo de resposta antes de testes com participantes.

### Reversão
- Frontend: selecionar deploy anterior validado do Pages.
- Banco: priorizar forward-fix compatível; não presumir que migrations antigas são reversíveis.
- Se restauração for necessária, avaliar conjuntamente PostgreSQL, Storage e consistência de referências.
- Até resolver incidente, suspender uso do app e retornar ao processo operacional atual.

## 8. Limites desta configuração

- Plano Free escolhido para homologação inicial, sem upgrade pago autorizado. Reavaliar limites, pausas, backup e custos antes de qualquer uso operacional contínuo.
- O painel Security Issues identificou a proteção contra senhas vazadas desativada. A documentação do Supabase informa que esse recurso exige Pro ou superior; manter como limitação conhecida do plano Free, sem upgrade automático.
- A configuração CORS está no segredo `ADMIN_USERS_ALLOWED_ORIGINS`, com origem exata do Pages. O teste de preflight em navegador foi concluído em 19/12/2026 com Playwright (§12). Antes disso, uma navegação direta ao endpoint sem token respondeu `UNAUTHORIZED_NO_AUTH_HEADER`, o que confirma exigência de autenticação, mas não prova CORS.
- Não há domínio próprio configurado; `pages.dev` é endereço temporário de homologação.
- Não há SMTP próprio configurado. Se recuperação por e-mail for necessária, isso precisa ser avaliado e testado separadamente.
- Projeto Supabase e Pages são recursos de homologação. Não reutilizar como produção sem decisão posterior documentada e autorização expressa.
- Não criar OS reais, contas de usuários reais, setores reais ou fotos operacionais. As duas OS fictícias do PT-07 (§16) foram autorizadas pelo proprietário.
- O piloto exige G4; produção tem gate e autorização independentes.

## 9. Handoff

Próxima atividade (histórico de migrations já reconciliado, funcionários fictícios criados pela tela e smoke autenticado de OS/Storage concluído em 19/12/2026, PT-06 §15 e PT-07 §16): concluir o PT-08; isolamento RLS entre setores já validado em banco local descartável (PT-04, §13); definir destino de backup, gerar dump + export Storage e restaurar em ambiente descartável. G2 não liberado; nenhum aparelho foi testado.


## 10. Atualização de execução — 18/12/2026 (horário de Brasília)

### Dados fictícios carregados
O arquivo `supabase/seed.sql` do repositório foi executado no projeto remoto, contendo somente catálogos fictícios:
- Setores: 4 (Alfa, Beta, Gama e Arquivado/inativo).
- Categorias: 5 (Elétrica, Hidráulica, Climatização, Estrutura e Arquivada/inativa).
- Locais: 5 (Bloco 1 — Térreo, Bloco 1 — Piso superior, Bloco 2, Área externa e Arquivado/inativo).
- Antes do primeiro gestor: zero Auth users, zero profiles e zero OS.
- Depois do primeiro gestor: 1 Auth user, 1 profile, zero OS, zero eventos e zero objetos de foto em Storage.

### RLS / privilégios revisados no projeto remoto
- RLS habilitado nas 12 tabelas dos schemas `public` e `private`.
- Schema `private` excluído dos schemas expostos pelo Data API; `public` e `graphql_public` selecionados.
- As tabelas administrativas de catálogo usam grants por coluna; `created_at` e `updated_at` não são liberados aos usuários autenticados.
- Tabelas de OS têm leitura autenticada com RLS e sem grants para `anon`.
- Funções administrativas `SECURITY DEFINER` em `public` (incluindo `bootstrap_first_manager`) não têm EXECUTE para `anon`, `authenticated` ou `PUBLIC`.
- Bucket `os-fotos`: privado; limite 5 MiB; MIME JPEG/PNG/WebP; policies apenas para `authenticated`.
- Dois avisos informativos no schema privado permanecem: tabelas internas com RLS sem policies; não adicionar policies permissivas só para silenciar o linter. O acesso pretendido é por helpers internos/ambiente administrativo.

### Limitações e bloqueios descobertos
- CORS não tinha sido validado por preflight do navegador nesta data. **Resolvido em 19/12/2026** com Playwright (§12).
- Supabase Free não inclui backups automáticos de projeto/PITR. Backup manual e restauração descartável continuam obrigatórios antes de G2.
- Security Issues sinaliza proteção contra senhas vazadas desabilitada. Supabase documenta esse recurso como Pro+; não fazer upgrade sem autorização.
- **Histórico de migrations precisava de reconciliação:** o registro remoto usava versões datadas de 19/12/2026, enquanto os prefixos dos cinco arquivos são de 18/12/2026. **Resolvido em 19/12/2026** sem reexecutar SQL (§11).

### Decisão de gate
O primeiro gestor fictício e a tela de troca de senha foram validados, mas PT-07 ainda está pendente e PT-08 está parcial (PT-02, PT-05, PT-04 e PT-06 concluídos em 19/12/2026). **G2 permanece bloqueado.**


## Smoke test adicional — recuperação de senha (18/12/2026)

Verificação read-only do fluxo público em `https://os-arena-homologacao.pages.dev/login`:
- Link `Esqueci minha senha` existe abaixo do botão Entrar.
- Destino: `/esqueci-senha`; a tela abre normalmente.
- Título: `Esqueceu a senha?`.
- Instrução exibida: “Peça a um gestor para definir uma nova senha temporária para você. No primeiro acesso com ela, o app pedirá que você crie uma senha própria.”
- Nota exibida: “O OS ARENA não envia e-mails de recuperação nesta versão.”
- Controle disponível: `Voltar para o login`.
- Não há campo de e-mail, campo de senha ou botão de envio. A tela é informativa e não faz autoatendimento.
- Nenhum dado foi digitado, formulário submetido, e-mail disparado, senha alterada ou sessão autenticada durante este teste.

Resultado: navegação e conteúdo informativo aprovados. Recuperação por e-mail/SMTP permanece fora da V1; o processo suportado é o gestor definir nova senha temporária.


## 11. Reconciliação do histórico de migrations — 19/12/2026

**Escopo:** somente a tabela de histórico `supabase_migrations.schema_migrations` do projeto `obgeyxzlixdaoqvageaw`. Nenhuma migration nova, nenhum SQL de migration reexecutado, nenhuma alteração de schema, RLS, grants, funções ou dados.

**Causa da divergência:** as cinco migrations foram aplicadas no remoto por um caminho que registrou como versão o horário da aplicação (19/12/2026, ~02:11 UTC), e não o prefixo timestamp do arquivo versionado (causa provável, inferida pelo padrão das versões). O conteúdo aplicado era o dos arquivos; só a chave de versão divergia, o que fazia o CLI enxergar 5 migrations locais "pendentes" e 5 remotas "desconhecidas".

**Comprovação de equivalência (antes do reparo):** para cada um dos 5 registros remotos, o `name` era o nome do arquivo e o MD5 do SQL armazenado em `statements` era idêntico ao MD5 do arquivo local correspondente:

| Arquivo | MD5 do arquivo = MD5 do SQL armazenado |
|---|---|
| `20261218030856_auth_profiles_sectors.sql` | `8788dd6efe78648f6f347bc0e936982a` |
| `20261218125222_etapa4_work_orders_core.sql` | `9579c9b7533c0c77005c62c1e2a5df08` |
| `20261218133843_etapa5_execution_history.sql` | `02f3418266486ebc54b8d67b206de892` |
| `20261218142933_p09_lock_requires_safety.sql` | `01f47873cc74c0ea69cd3c44c26e9415` |
| `20261218144951_d017_remove_requires_safety.sql` | `9e86df5b80229076fa2ee15271d7e348` |

**Comandos usados** (Supabase CLI 3.7.0 do projeto, executados separadamente e conferidos entre si; credenciais omitidas):

```text
npx --no-install supabase migration list --remote=obgeyxzlixdaoqvageaw
npx --no-install supabase migration repair 20261219021134 20261219021137 20261219021142 20261219021145 20261219021149 --status reverted --remote=obgeyxzlixdaoqvageaw --yes
npx --no-install supabase migration list --remote=obgeyxzlixdaoqvageaw
npx --no-install supabase migration repair 20261218030856 20261218125222 20261218133843 20261218142933 20261218144951 --status applied --remote=obgeyxzlixdaoqvageaw --yes
npx --no-install supabase migration list --remote=obgeyxzlixdaoqvageaw
npx --no-install supabase db push --dry-run --remote=obgeyxzlixdaoqvageaw
npx --no-install supabase db query --read-only --remote=obgeyxzlixdaoqvageaw -f <snapshot>.sql
```

`migration repair` altera apenas o histórico: `reverted` remove o registro da versão e `applied` insere o registro sem executar o SQL. Não foram usados `db reset`, `db push` sem `--dry-run`, migration down nem UPDATE/DELETE manual na tabela de histórico.

**Listagem final (`migration list`, saída JSON do CLI 3.7.0):**

```json
{"migrations":[
 {"local":"20261218030856","remote":"20261218030856","time":"2026-12-18 03:08:56"},
 {"local":"20261218125222","remote":"20261218125222","time":"2026-12-18 12:52:22"},
 {"local":"20261218133843","remote":"20261218133843","time":"2026-12-18 13:38:43"},
 {"local":"20261218142933","remote":"20261218142933","time":"2026-12-18 14:29:33"},
 {"local":"20261218144951","remote":"20261218144951","time":"2026-12-18 14:49:51"}],
 "message":"Migrations listed"}
```

O CLI rotula o alvo como `production`; é o branch principal interno do Supabase (ver §2.2), não produção do OS ARENA.

**Dry-run:** `db push --dry-run` retornou `{"upToDate":true,"dryRun":true,"migrations":[],"seeds":[],"roles":[],"message":"Remote database is up to date."}`.

**Banco inalterado (snapshot read-only antes × depois, idêntico):** 12 tabelas (`public` + `private`), todas com RLS; contagens: sectors 4, categories 5, locations 5, profiles 1, Auth users 1, work_orders e demais tabelas de OS 0, objetos em `os-fotos` 0; coluna `requires_safety` ausente; trigger `work_orders_lock_requires_safety` ausente; 64 funções `public`/`private` com MD5 agregado das definições idêntico (funções finais da Etapa 5/D-017 presentes, `wo_create`/`wo_update` sem `p_requires_safety`).

**Observação de formato:** os registros recriados por `repair --status applied` seguem o formato padrão do CLI: `name` sem o prefixo de versão (ex.: `auth_profiles_sectors`) e `statements` dividido em vários comandos a partir do arquivo local. Isso é esperado e não indica diferença de conteúdo.

**Regra daqui em diante:** novas migrations devem ser criadas como arquivo versionado e aplicadas pelo fluxo do CLI (`db push`, precedido de `--dry-run` e com autorização da etapa), para que versão remota e prefixo local continuem iguais.


## 12. Validação CORS da Edge Function `admin-users` — 19/12/2026

> Na solicitação do proprietário este teste foi chamado de "PT-04". Na matriz desta página, CORS é o **PT-05**; PT-04 continua sendo o isolamento RLS entre setores, ainda pendente. O resultado é registrado em PT-05.

**Ambiente:** Playwright 1.66.1 (`@playwright/test` do projeto) dirigindo o Google Chrome 159.0.8154.108 instalado (canal `chrome`), sem cabeçalho `Origin` forjado: cada `fetch()` rodou dentro de uma página carregada na origem testada. Endpoint: `https://obgeyxzlixdaoqvageaw.supabase.co/functions/v1/admin-users`. Requisição: `POST` com `Content-Type: application/json` e `Authorization: Bearer` com token **inválido fictício** (gera preflight). Nenhuma credencial, conta ou dado foi usado ou alterado. Pages no commit `93b982f` (deploy automático Cloudflare Pages concluído com sucesso).

**Origem autorizada — `https://os-arena-homologacao.pages.dev` (página `/login` real):**
- Preflight `OPTIONS` → **204**, com `Access-Control-Allow-Origin: https://os-arena-homologacao.pages.dev`, `Access-Control-Allow-Methods: POST, OPTIONS`, `Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type`, `Access-Control-Max-Age: 600`, `Vary: Accept-Encoding, Origin`.
- O navegador **enviou o POST** e o `fetch()` resolveu com status **401** `{"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT"}`. É a rejeição do token inválido pelo gateway (`verify_jwt=true`), esperada; não é falha de CORS.
- **Resultado: aprovado.**

**Origem não autorizada — `http://localhost:4173` (servidor HTTP local temporário):**
- Preflight `OPTIONS` → 204 **sem** `Access-Control-Allow-Origin` nem `Allow-Methods`/`Allow-Headers` (apenas `Vary: Accept-Encoding, Origin`).
- O navegador **bloqueou o POST** (`net::ERR_FAILED`, `corsError: PreflightMissingAllowOriginHeader`); o `fetch()` falhou com `TypeError: Failed to fetch` e o console registrou o bloqueio por CORS policy. O POST não chegou ao servidor.
- **Resultado: aprovado.**

**Conferência direta (curl, preflight com `Origin` explícito):** mesma resposta. Para a origem do Pages, 204 com `Access-Control-Allow-Origin` exato; para `http://localhost:4173`, 204 sem cabeçalhos CORS.

**Observações:**
- Uma primeira tentativa com origem `http://localhost` simulada por `page.route` foi descartada. Com interceptação ativa, o próprio Playwright responde o preflight e devolve a origem pedida, o que não reflete o servidor. O teste válido usou um servidor local real.
- As respostas 401 do gateway do Supabase (token ausente ou inválido, antes de a função rodar) trazem `Access-Control-Allow-Origin: *`. Elas só contêm a mensagem de erro, e uma requisição com `Authorization` de origem não autorizada nem chega a ser enviada, porque o preflight falha. Não é preciso corrigir; fica só como registro.
- O caminho da função com JWT válido (respostas da própria função) não foi exercitado aqui; ele fica para o smoke autenticado (PT-07). O código aplica os mesmos cabeçalhos CORS a todas as respostas.

**Nada a corrigir.** PT-05 concluído.


## 13. Isolamento RLS entre setores (PT-04) — 19/12/2026

**Decisão:** o proprietário escolheu executar o PT-04 em banco descartável (opção 3), porque no Supabase de homologação OS não podem ser apagadas (trigger `before delete` em `work_orders`) e perfis ficam presos às OS por `on delete restrict`: o teste deixaria dados residuais. Foi usado o Supabase **local** em Docker; nenhum projeto remoto foi criado e o Supabase de homologação não foi acessado.

**Ambiente:** Docker 29.10.2; Supabase CLI 3.7.0 (devDependency); stack local já em execução. `npx supabase db reset` aplicou as mesmas 5 migrations da homologação (versões idênticas às de §2.3, conferidas por `migration list`) e `supabase/seed.sql` (setores Alfa, Beta, Gama e Arquivado). Antes do teste: 0 usuários, 0 perfis, 0 OS.

**Script versionado:** `scripts/test-rls-sector-isolation.mjs` (recusa hosts que não sejam localhost/127.0.0.1; senhas geradas e mantidas só em memória, nunca impressas nem gravadas). Ele exercita o caminho real pela API (Auth + PostgREST + Edge Function), sem SQL manual em `auth.users`:
1. Gestor fictício `gestor.pt04@teste.local` via `bootstrap_first_manager` (mesmo fluxo de `scripts/bootstrap-first-manager.mjs`) e troca obrigatória de senha.
2. Funcionários `func.alfa.pt04@teste.local` (Setor Alfa) e `func.beta.pt04@teste.local` (Setor Beta) criados pelo gestor via Edge Function `admin-users` (`action: create`), cada um com troca obrigatória de senha no primeiro acesso.
3. Duas OS fictícias abertas pelo gestor com `wo_create`: `OS-2026-0001` (Alfa) e `OS-2026-0002` (Beta).

**Resultado: 56/56 verificações aprovadas.** Nas tentativas cruzadas foi usada a versão correta da OS, para que o bloqueio venha da regra de acesso e não de conflito de versão.

| Grupo | O que foi verificado (A = funcionário Alfa, B = funcionário Beta, G = gestor) | Resultado |
|---|---|---|
| Leitura própria | A e B listam só a OS do próprio setor; leem os eventos dela; leem só o próprio perfil | Aprovado |
| Leitura cruzada | A/B não leem a OS do outro setor pelo id (0 linhas), nem seus eventos, nem `wo_actor_names` / `wo_participant_candidates` dela (0 linhas) | Bloqueado, como esperado |
| Execução cruzada (RPC) | `wo_start`, `wo_save_execution`, `wo_complete`, `wo_pause`, `wo_add_material`, `wo_add_participant`, `wo_photo_reserve` na OS do outro setor | Bloqueado: `P0001 work_order_not_found` (14/14) |
| Escrita direta | `UPDATE` direto em `work_orders` na OS do outro setor | Bloqueado: `42501 permission denied for table work_orders` |
| Papel | Funcionário abrir OS (mesmo no próprio setor) e cancelar a própria OS | Bloqueado: `P0001 actor_not_active_manager` |
| Integridade | Após as tentativas cruzadas, as duas OS seguem `aberta`, versão 1, título original | Aprovado |
| Execução própria | A e B iniciam, registram diagnóstico/observações, adicionam material e concluem a OS do próprio setor | Aprovado |
| Histórico | Histórico individual de cada funcionário mostra só a própria OS; A consultar o histórico de B | Aprovado / bloqueado (`P0001 forbidden`) |
| Gestor | Lista as OS e eventos dos dois setores; reabre e adiciona material nas OS de Alfa e Beta; lê as conclusões; consulta o histórico individual de B | Aprovado |

**Regressão:** `npx supabase test db` (pgTAP) → 6 arquivos, 240 testes, `Result: PASS`.

**Limpeza:** `npx supabase db reset` ao final; conferido 0 usuários Auth, 0 perfis, 0 OS e 0 objetos de Storage no banco local. A stack local continua em execução, como estava antes do teste. Nenhum dado foi criado no Supabase de homologação.

**Limites:** o teste prova as regras do banco (RLS, grants e RPCs) com o mesmo schema da homologação, não a infraestrutura remota em si. Upload real de foto não foi feito (só a reserva, bloqueada no outro setor). Os funcionários fictícios da homologação foram criados no PT-06 (§15); o smoke autenticado de OS/Storage pelo app continua no PT-07.

**PT-04 concluído.**

## 14. Backup e restauração (PT-08) — 19/12/2026

**Escopo:** backup lógico do PostgreSQL do projeto de homologação (`obgeyxzlixdaoqvageaw`, Free) e exportação separada do Storage, restaurados em Supabase **local descartável** (stack Docker própria, `project_id` `restore-pt08`, portas 556xx, separada da stack de desenvolvimento). Na homologação só houve leitura: `db dump` e `db query --read-only` (a CLI usa um papel de login temporário). Nada foi restaurado nem alterado lá.

### 14.1 Backup (Supabase CLI 3.7.0)
```bash
REF=obgeyxzlixdaoqvageaw; OUT=C:/Backups/OS-ARENA/homologacao/20261219
npx supabase db dump --remote=$REF --role-only            -f $OUT/db/roles.sql
npx supabase db dump --remote=$REF                        -f $OUT/db/schema.sql
npx supabase db dump --remote=$REF --data-only --use-copy -f $OUT/db/data.sql
# O dump de schema não inclui o schema storage nem o histórico de migrations:
npx supabase db query --read-only --remote=$REF ...  # gerou db/storage_policies.sql (3 policies os_fotos_*, a partir de pg_policies)
npx supabase db query --read-only --remote=$REF ...  # gerou db/migration_history.sql (5 versões de supabase_migrations)
npx supabase storage ls -r ss:///os-fotos/ --experimental --remote=$REF   # paths: [] (bucket vazio)
```
- `data.sql` contém linhas de `auth.*`, `public.*`, `private.*` e `storage.*` (com hash de senha da conta fictícia). Por isso **nenhum arquivo de backup vai para o Git**.
- **Storage:** o bucket `os-fotos` tinha **0 objetos**. `storage cp -r` falha com bucket vazio (`StorageObjectNotFoundError`), e isso ficou registrado em `storage/MANIFEST.txt`. A configuração do bucket (privado, 5 MB, jpeg/png/webp) está em `data.sql` (`storage.buckets`).
- **Integridade:** `SHA256SUMS` cobre os 16 arquivos (dumps, scripts de restauração e evidências); `sha256sum -c SHA256SUMS` deu OK em todos. Tamanho total: cerca de 223 KB.

### 14.2 Restauração em ambiente descartável
```bash
npx supabase start --workdir <scratch>/restore-pt08 -x studio,mailpit,realtime,edge-runtime,logflare,vector,imgproxy,supavisor,postgres-meta
docker exec supabase_db_restore-pt08 psql -U supabase_admin -d postgres --single-transaction -v ON_ERROR_STOP=1 \
  -f roles.sql -f schema.sql -f acl_reset.sql -f grants.sql -f storage_policies.sql -f migration_history.sql \
  -c "SET session_replication_role = replica" -f data.sql        # exit 0, sem erros
```
Lições do procedimento (necessárias para uma restauração real):
1. **Rodar como `supabase_admin`.** Com `postgres` dá `permission denied for table buckets_vectors`; a transação única desfez tudo.
2. **Neutralizar os default privileges do destino.** Na 1ª restauração, 36 objetos (24 funções e 12 tabelas) receberam grants extras para `anon`, `authenticated` e `service_role`, por exemplo `anon` com EXECUTE em `admin_*` e ALL em `work_orders`. O pg_dump só emite GRANT/REVOKE em relação ao padrão do Postgres (PUBLIC), e os default privileges do Supabase acrescentam o resto. Correção: `acl_reset.sql`, versionado em `scripts/restore-acl-reset.sql`, revoga tudo desses papéis em `public`/`private`. Depois, `grants.sql` (as 161 linhas GRANT/REVOKE de objetos extraídas do próprio `schema.sql`) reaplica as permissões da origem. **Sem esse passo, a cópia restaurada fica mais permissiva que a origem.**
3. `storage_policies.sql` e `migration_history.sql` são obrigatórios, porque o dump de schema não os contém.

### 14.3 Comparação origem × restaurado (após o procedimento corrigido)
| Item | Resultado |
|---|---|
| Tabelas / RLS | 12 tabelas, 12 com RLS; lista e md5 iguais |
| Colunas, constraints, índices, triggers | md5 iguais |
| Funções | 64; `pg_get_functiondef`, `SECURITY DEFINER`, `search_path` e owner iguais |
| Policies | 16 em `public` e 3 em `storage.objects` (`os_fotos_*`); md5 iguais |
| ACL por objeto (`aclexplode`) | **89/89 iguais**: 64 funções, 14 tabelas/sequências, 9 ACLs de coluna, 2 schemas |
| Migrations | 5 versões idênticas |
| Registros | setores 4, categorias 5, locais 5, perfis 1, OS/eventos/fotos/materiais/participantes/conclusões 0, contadores 0, resets 0; md5 de catálogos/perfis iguais |
| Auth | 1 usuário e 1 identidade; md5 iguais |
| Storage | bucket `os-fotos` com config igual; 0 objetos na origem e no destino |

O snapshot resumido deu 33/34 iguais. O único item diferente, `table_grants_md5` = NULL na origem, vem da visibilidade do `information_schema` para o papel temporário da CLI. A comparação por `aclexplode`, acima, substitui esse item.

**Smoke no destino:** `anon` recebe `42501` em `sectors` e na RPC `wo_count_concluded_today`; `service_role` lê 4 setores. Também houve um round-trip sintético no `os-fotos` local: um arquivo fictício foi enviado e baixado com SHA-256 idêntico, e a leitura por `anon` foi negada.

**Limpeza:** `supabase stop --no-backup` removeu a stack `restore-pt08`. A stack de desenvolvimento seguiu intacta.

### 14.4 Localização e retenção
- **Local atual:** `C:\Backups\OS-ARENA\homologacao\20261219\` (`db/`, `storage/`, `verificacao/`, `SHA256SUMS`), no disco local do computador do proprietário, fora do repositório. **Não é destino externo seguro:** sem cópia fora da máquina e sem criptografia dedicada.
- **Retenção proposta (a aprovar):** guardar enquanto durar a homologação e manter os 3 backups mais recentes. Depois que houver dados reais, fazer backup ao menos semanal e antes de cada migration, guardar 30 dias e manter cópia criptografada em destino externo definido pelo proprietário. Para dados fictícios, apagar quando o ambiente de homologação for encerrado.

### 14.5 Status
**PT-08 parcial.** O procedimento de backup e restauração foi provado (estrutura, RLS, ACLs, funções, registros e configuração do Storage restaurados e equivalentes). Pendências:
1. **Destino externo seguro e retenção:** o proprietário precisa definir e aprovar. Hoje só existe a cópia no disco local.
2. **Storage com objetos reais:** a exportação da origem foi validada só com o bucket vazio. Repetir `storage cp` quando houver fotos fictícias. O PT-07 (§16) removeu as fotos de teste ao final; o bucket está vazio de novo, então será preciso enviar uma foto fictícia para esse teste.
3. Login de conta fictícia e abertura de foto no ambiente restaurado não foram testados: a senha da conta não é conhecida e não há fotos.

---

## 15. Contas fictícias de funcionários pela interface (PT-06) — 19/12/2026

### 15.1 Integração
- Tela **Usuários** ligada à Edge Function `admin-users` (commit `cf90d48`): lista e detalhe lidos de `profiles` via RLS; criar, editar nome/setor, desativar, reativar e gerar nova senha temporária pela função.
- A senha temporária é gerada no servidor e mostrada uma única vez, só na memória da tela. O gestor não altera o próprio cadastro pela tela; a função também recusa isso.
- Barra e dados de demonstração removidos do app.
- Correção feita durante a criação na homologação: o botão **Copiar senha** falhava sem aviso quando o navegador bloqueava a área de transferência. Agora tenta uma cópia alternativa e, se ela também falhar, avisa e deixa a senha selecionada para cópia manual.

### 15.2 Testes locais (Supabase local, dados fictícios)
| Verificação | Resultado |
|---|---|
| E2E `e2e/users.spec.ts` | 7/7: criação com setor obrigatório; aviso de cópia bloqueada; e-mail repetido; edição e mudança de setor; troca obrigatória no primeiro acesso com o novo setor; desativação (login recusado); reativação; gestor sem controles no próprio cadastro |
| E2E completo | 27/27 |
| pgTAP | 240/240, em banco recém-resetado (com sobras da E2E, `02_admin_rpcs` falha porque supõe um único gestor ativo; ver `docs/18-auth-local.md`) |
| `admin-users` (Deno) | 21/21 |
| Typecheck, oxlint, build | OK |

### 15.3 Homologação
- Deploy do Cloudflare Pages do commit `cf90d48` concluído com sucesso. O bundle publicado contém os novos módulos da tela Usuários.
- **Gestor de teste:** a senha anterior não estava disponível. Com autorização do proprietário, foi definida uma nova senha temporária pela API administrativa da Auth (chave secreta usada só em memória, sem gravar em arquivo). Não houve SQL em `auth.users` e o perfil não foi alterado (`gestor`, ativo, `must_change_password=false`). O proprietário entrou na conta pelo navegador; a senha não está neste repositório.
- **Funcionários criados pela própria interface**, logado como gestor:

| Nome | E-mail | Setor | Estado na lista |
|---|---|---|---|
| Funcionária Alfa Homologação | `funcionario.alfa@os-arena.test` | Setor Alfa | Ativo · troca de senha pendente |
| Funcionário Beta Homologação | `funcionario.beta@os-arena.test` | Setor Beta | Ativo · troca de senha pendente |

- As senhas temporárias apareceram só na tela e foram anotadas pelo proprietário. Não foram copiadas para documentos, commits ou logs.

### 15.4 Status
**PT-06 concluído.** Pendências para G2: PT-07 (smoke autenticado de OS/Storage com essas contas) e conclusão do PT-08. O primeiro login dos funcionários (troca obrigatória na homologação) fica para o PT-07.

---

## 16. Smoke autenticado de OS e Storage (PT-07) — 19/12/2026

Autorizado pelo proprietário. Executado no app publicado (`https://os-arena-homologacao.pages.dev`, commit `f47a8d2`), no painel de navegador do Claude Code. Só dados fictícios. O proprietário fez os logins e as trocas de senha; nenhuma senha foi vista, digitada pelo agente ou registrada.

### 16.1 Ponto de partida
- Repositório sincronizado com `origin/main` (`f47a8d2`).
- Nenhuma OS na homologação (painel do gestor zerado).
- Bucket `os-fotos` vazio (`supabase storage ls -r ss:///os-fotos/ --experimental --remote=obgeyxzlixdaoqvageaw` → `paths: []`).

### 16.2 OS criadas (mínimo necessário: uma por setor)
Criadas pelo gestor fictício pela tela **Nova OS**. OS não podem ser apagadas fisicamente; ficam registradas aqui:

| Código | Título | Setor | Categoria | Local | Prioridade | Estado final |
|---|---|---|---|---|---|---|
| `OS-2026-0001` | [PT-07] Teste fictício Setor Alfa | Setor Alfa | Elétrica | Bloco 2 · Sala fictícia A | Normal | **Concluída** (1 conclusão) |
| `OS-2026-0002` | [PT-07] Teste fictício Setor Beta | Setor Beta | Hidráulica | Área externa · Ponto fictício B | Normal | **Concluída** (1 conclusão) |

Eventos de cada OS: `criada` → `iniciada` → `concluida`. Cada uma tem 1 material fictício, 0 fotos e 1 relatório de conclusão fictício.

### 16.3 Primeiro login e troca obrigatória
| Conta | Resultado |
|---|---|
| `funcionario.alfa@os-arena.test` | Primeiro login com senha temporária levou à troca obrigatória; depois: `role=funcionario`, `active=true`, `must_change_password=false` (lido via REST com a sessão da própria conta) |
| `funcionario.beta@os-arena.test` | Idem |

### 16.4 Smoke por funcionário
| Verificação | Alfa (`OS-2026-0001`) | Beta (`OS-2026-0002`) |
|---|---|---|
| Início e lista **OS do setor** | Só a própria OS; "1 OS no total" | Só a própria OS; "1 OS no total" |
| Leitura da OS | Detalhe completo | Detalhe completo |
| Iniciar execução | "Execução iniciada."; estado `em_andamento` | Idem |
| Diagnóstico e observações | Salvos e conferidos via REST | "Execução salva."; conferidos via REST |
| Material | "Fita isolante fictícia", 2 un | "Veda-rosca fictício", 1 un |
| Participante | Incluído automaticamente | Incluído automaticamente |
| Upload de foto (galeria) | "Foto enviada."; 1/10 | 1/10; "Restam 9 de 10" |
| Visualização | Imagem renderizada (64 px); download por URL assinada com 179 B e SHA-256 igual ao arquivo enviado | Idem |
| URL pública do objeto | 400 (bucket privado) | 400 |
| Remoção da foto | 0/10; linha em `work_order_photos` removida; objeto sumiu do bucket (CLI) | Idem; leitura autenticada do objeto → 400 |
| Conclusão com relatório | "OS concluída."; `concluida`, `completion_count=1` | Idem |
| **Meu perfil** → histórico individual | `OS-2026-0001` Concluída | `OS-2026-0002` Concluída |

Arquivo de teste: PNG fictício 64×64, 179 B, SHA-256 `ee8e1a1f96befa6a6d651a1e11e5055adaf98c4493abc58fc4f48276165a5678`, fora do repositório.

### 16.5 Isolamento entre setores (cada conta com a própria sessão)
| Tentativa | Alfa → OS da Beta | Beta → OS da Alfa |
|---|---|---|
| Abrir `/os/<código do outro setor>` no app | "OS não encontrada… pode pertencer a outro setor" | Idem |
| `GET work_orders?code=eq.<outro>` | 200, `[]` | 200, `[]` |
| `GET` em eventos, materiais, conclusões e fotos da OS do outro setor | — | 200, `[]` nas quatro tabelas (OS da Alfa já com dados) |
| `PATCH work_orders` direto na OS do outro setor | — | 403 `permission denied for table work_orders` (escrita só pelas RPCs) |
| Listar a pasta da OS do outro setor no Storage | — | 200, `[]` |
| Enviar arquivo para a pasta da OS do outro setor | — | 403 `new row violates row-level security policy` (nada gravado) |

### 16.6 Limpeza do Storage
`supabase storage ls -r ss:///os-fotos/ ... --remote=obgeyxzlixdaoqvageaw` após cada remoção e ao final: `paths: []`. Nenhum arquivo de teste ficou no bucket. As contas Alfa e Beta saíram ao final (token local removido).

### 16.7 Observações
1. **Sem botão "Sair" para funcionário no celular.** No layout estreito, o funcionário só tem Início, OS do setor e Meu perfil; o "Sair" fica na barra lateral, que só aparece em telas largas (o gestor tem "Sair" em **Mais**). Para sair foi preciso alargar a janela. Não corrigido aqui (fora do escopo do PT-07). **Corrigido depois — ver §17.**
2. O painel de navegador do Claude Code bloqueia `confirm()` nativo, então "Remover foto" não seguia. Para o teste, o `confirm` foi substituído uma única vez na página (mensagem conferida: "Remover esta foto da OS?") e o botão real foi clicado. Limitação da ferramenta, não do app; confirmar nos aparelhos.
3. Após remover a foto, a URL assinada antiga ainda abriu **no mesmo navegador** (cópia em cache local). Pela máquina (curl) e com `cache: 'reload'` a mesma URL respondeu 400, e o CLI confirmou o bucket vazio. O objeto foi apagado no servidor; o cache local só dura até a URL assinada expirar (1 h). Não há cache do Storage no service worker (`runtimeCaching: []`).
4. A cada navegação o console mostrou "An unknown error occurred when fetching the script." e a página não ficou controlada por service worker. Provável restrição do painel ao registrar o service worker; o app funcionou. Verificar a instalação do PWA nos aparelhos (P-13).

### 16.8 Verificações locais
Só documentação mudou neste registro. Typecheck, oxlint e build OK; E2E local 27/27 (Supabase local, dados fictícios).

### 16.9 Status
**PT-07 concluído** (observação 1 corrigida em §17). Pendência para G2: conclusão do PT-08 (destino externo seguro aprovado pelo proprietário; o bucket voltou a ficar vazio, então a repetição de `storage cp` com objetos ainda exige fotos fictícias presentes no momento do backup). **G2 não foi declarado aprovado**: depende de avaliação do proprietário.

## 17. Correção: Sair no layout de celular (achado do PT-07)

**Data:** 19/12/2026. Só código e testes locais; nenhuma conta, dado ou configuração remota alterada.

- **Problema:** em telas estreitas (< 1024 px) a barra lateral, única com "Sair" para o funcionário, fica oculta; a tela **Mais** (com "Sair") é exclusiva de gestor.
- **Correção:** botão **Sair** em **Meu perfil** (`src/features/profile/ProfilePage.tsx`), item que já está na barra inferior de todos. Reutiliza o mesmo `signOut()` de `useAuth` usado na barra lateral e em **Mais** (sessão local descartada, volta ao login). Classe `.mobile-only` (`src/styles/app.css`) o oculta a partir de 1024 px, onde o "Sair" da barra lateral está visível; assim não há botão duplicado no desktop.
- **Testes:** novo `e2e/logout.spec.ts` — gestor (via **Mais**) e funcionário (via **Meu perfil**) saem em 390 px; ambos saem pela barra lateral em 1280 px, com o botão do perfil oculto; funcionário sai pelo perfil em 768 px. Após sair, `/os` redireciona para `/login`.
- **Verificações locais:** oxlint, typecheck (app e E2E) e build OK; E2E local **32/32** (27 anteriores + 5 novos), Supabase local e usuários fictícios.
- **Pendente:** conferir nos aparelhos reais (P-13).
