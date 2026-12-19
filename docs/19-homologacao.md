# 19 — Homologação: ambiente e runbook

**Atualizado:** 18/12/2026 (America/Sao_Paulo)  
**Projeto:** OS ARENA — homologação exclusiva  
**Estado:** ambiente gratuito configurado; primeiro gestor fictício criado e login obrigatório validado. G2 continua bloqueado por testes remotos pendentes, backup/restauração e reconciliação do histórico de migrations.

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

Cinco migrations foram confirmadas no histórico remoto, na ordem abaixo. Os nomes são os arquivos existentes em `supabase/migrations/`; o primeiro campo é a versão registrada pelo ambiente remoto.

| Versão registrada | Migration do repositório |
|---|---|
| `20261219021134` | `20261218030856_auth_profiles_sectors` |
| `20261219021137` | `20261218125222_etapa4_work_orders_core` |
| `20261219021142` | `20261218133843_etapa5_execution_history` |
| `20261219021145` | `20261218142933_p09_lock_requires_safety` |
| `20261219021149` | `20261218144951_d017_remove_requires_safety` |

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

**Teste ainda pendente:** executar uma chamada/preflight de origem permitida (Pages) e outra de origem não permitida, comprovando cabeçalho `Access-Control-Allow-Origin` apenas para a origem aprovada. Não marcar PT-05 como concluído antes da evidência.

## 4. Matriz de prontidão G2 (PT-01 a PT-08)

| ID | Critério | Estado em 18/12/2026 | Evidência / próxima ação |
|---|---|---|---|
| PT-01 | Hospedagem HTTPS e acesso ao app | **Concluído** | Pages online em HTTPS; deploy Production bem-sucedido e URL verificada. |
| PT-02 | Migrations e versão do banco | **Parcial — bloqueio de sincronização** | Cinco migrations aplicadas e projeto saudável, mas as versões registradas no remoto não coincidem com os prefixos timestamp dos arquivos do repositório. Não executar `supabase db push` nem aplicar migrations adicionais até reconciliar o histórico. |
| PT-03 | Auth e cadastro público desligado | **Concluído** | Signup OFF; Email ON; Site URL e única Redirect URL no Pages. |
| PT-04 | RLS e isolamento por setor | **Parcial** | Todas as 12 tabelas `public` têm RLS ativo; schema `private` não está exposto via Data API; grants/policies e bucket privado revisados. Falta teste remoto com dois funcionários em setores distintos. |
| PT-05 | CORS restrito | **Parcial** | Secret configurado para origem exata; falta teste positivo/negativo de preflight/chamada. |
| PT-06 | Contas de teste fictícias | **Parcial** | Um gestor fictício `.test` criado, perfil `gestor` ativo e troca obrigatória de senha. Dois funcionários fictícios ainda não criados; criação pela interface de automação foi bloqueada. |
| PT-07 | Build e smoke test | **Parcial** | Build/deploy e variáveis confirmados; login do gestor fictício, redirecionamento obrigatório para `/trocar-senha` e logout passaram. Falta smoke de leitura/escrita das OS e Storage com perfis de teste. |
| PT-08 | Backup e restauração em ambiente descartável | **Não executado — limitação Free** | O painel confirma que Free não inclui backups de projeto/PITR. Necessário definir destino/retention e exportar dump via Supabase CLI; Storage deve ser exportado separadamente; restaurar em ambiente descartável. |

**G2 não está liberado.** PT-02 também virou bloqueio de sincronização: versões do histórico remoto são `20261219021134`, `20261219021137`, `20261219021142`, `20261219021145`, `20261219021149`, enquanto os arquivos versionados começam com `20261218030856`, `20261218125222`, `20261218133843`, `20261218142933`, `20261218144951`. Não rodar `supabase db push`, reset ou migrations remotas até um procedimento de reconciliação revisado. PT-04, PT-05, PT-06, PT-07 e PT-08 ainda requerem evidências. Mesmo depois de G2, os testes físicos dependem dos aparelhos disponibilizados pelo proprietário.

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
- Nenhum funcionário fictício foi criado.
- A tentativa de criá-los pela automação do painel foi bloqueada pelas proteções da ferramenta; não houve alteração parcial confirmada.
- Sem dois perfis de funcionários, o teste de isolamento entre setores não pode ser executado.
- A tela de gestão de usuários do app ainda não está ligada à Edge Function `admin-users`; integração é necessária para provisionar funcionários diretamente pelo app. Não contornar isso com SQL manual em `auth.users`.
- `scripts/bootstrap-first-manager.mjs` continua sendo local-only; não executar contra remoto.

## 7. Backup, suporte e reversão

### Backup/restauração
1. Definir onde guardar backup e retenção fora do GitHub.
2. Obter dump lógico do PostgreSQL e exportação separada dos objetos do bucket privado `os-fotos`.
3. Não presumir que backup do banco inclui Storage.
4. Restaurar em projeto/ambiente descartável, nunca sobre dados a preservar.
5. Verificar estrutura, contagens de OS/eventos/fotos, login de conta fictícia e abertura de foto.
6. Registrar data, ambiente descartável e resultado sem dados pessoais ou segredos.

O teste de backup/restauração ainda não foi executado. O painel do projeto confirmou que o plano Free não inclui backups automáticos de projeto ou PITR; não há botão de download/backup disponível nesse plano. A exportação manual deverá usar Supabase CLI (`db dump`) e cópia separada dos objetos Storage. Até aqui, não foi criado nenhum arquivo de backup.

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
- A configuração CORS está no segredo `ADMIN_USERS_ALLOWED_ORIGINS`, com origem exata do Pages. O teste browser de preflight não foi concluído: a automação disponível não executa JavaScript `fetch()` no contexto da página. Uma navegação direta ao endpoint sem token respondeu `UNAUTHORIZED_NO_AUTH_HEADER`, o que confirma exigência de autenticação, mas não prova CORS.
- Não há domínio próprio configurado; `pages.dev` é endereço temporário de homologação.
- Não há SMTP próprio configurado. Se recuperação por e-mail for necessária, isso precisa ser avaliado e testado separadamente.
- Projeto Supabase e Pages são recursos de homologação. Não reutilizar como produção sem decisão posterior documentada e autorização expressa.
- Não criar OS, contas de usuários reais, setores reais ou fotos operacionais.
- O piloto exige G4; produção tem gate e autorização independentes.

## 9. Handoff

Próxima atividade: reconciliar com segurança o histórico remoto de migrations antes de qualquer `db push`; obter uma via autorizada para criar dois funcionários fictícios e integrar/validar `admin-users`; executar teste CORS por preflight com Origin; testar RLS entre setores com duas contas; definir destino de backup, gerar dump + export Storage e restaurar em ambiente descartável. G2 não liberado; nenhum aparelho foi testado.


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
- CORS ainda não foi validado por preflight do navegador. A variável está configurada, mas o teste requer execução de `fetch()` na origem da hospedagem; automação de navegador atual não fornece console/JS.
- Supabase Free não inclui backups automáticos de projeto/PITR. Backup manual e restauração descartável continuam obrigatórios antes de G2.
- Security Issues sinaliza proteção contra senhas vazadas desabilitada. Supabase documenta esse recurso como Pro+; não fazer upgrade sem autorização.
- **Histórico de migrations precisa de reconciliação:** o registro remoto usa versões datadas de 19/12/2026, enquanto os prefixos dos cinco arquivos versionados no Git são 18/12/2026. Não rodar `supabase db push`, reset ou migrations adicionais até comparar `supabase migration list --linked`, schema remoto e histórico e definir correção não destrutiva.

### Decisão de gate
O primeiro gestor fictício e a tela de troca de senha foram validados, mas PT-04/PT-05/PT-06/PT-07/PT-08 e reconciliação PT-02 ainda estão pendentes. **G2 permanece bloqueado.**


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
