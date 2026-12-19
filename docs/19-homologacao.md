# 19 — Homologação: ambiente e runbook

**Atualizado:** 18/12/2026 (America/Sao_Paulo)  
**Projeto:** OS ARENA — homologação exclusiva  
**Estado:** infraestrutura gratuita provisionada; configuração Auth/CORS aplicada e revisitada; verificações de G2 ainda incompletas.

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
| PT-02 | Migrations e versão do banco | **Concluído** | Projeto saudável; cinco migrations no histórico remoto, em ordem. |
| PT-03 | Auth e cadastro público desligado | **Concluído** | Signup OFF; Email ON; Site URL e única Redirect URL no Pages. |
| PT-04 | RLS e isolamento por setor | **Parcial** | Testes locais aprovados; ainda executar smoke de permissões/isolamento no projeto remoto com contas fictícias. |
| PT-05 | CORS restrito | **Parcial** | Secret configurado para origem exata; falta teste positivo/negativo de preflight/chamada. |
| PT-06 | Contas de teste fictícias | **Não executado** | Criar primeiro gestor por procedimento administrativo seguro e, depois, contas fictícias; nenhuma conta criada até aqui. |
| PT-07 | Build e smoke test | **Parcial** | Build/deploy e variáveis confirmados; falta smoke autenticado dos fluxos principais. |
| PT-08 | Backup e restauração em ambiente descartável | **Não executado** | Definir destino/retention/responsável; gerar backup do banco e cópia separada do Storage; restaurar em ambiente descartável e verificar. |

**G2 não está liberado** enquanto PT-04, PT-05 e PT-07 não tiverem evidência suficiente e PT-06/PT-08 não forem executados. Mesmo depois de G2, os testes físicos dependem dos aparelhos disponibilizados pelo proprietário.

## 5. Verificações de segurança do Supabase

A verificação de segurança foi concluída pelo painel de issues do projeto:
- Achados críticos: nenhum.
- Achados de alerta: nenhum.
- Dois achados informativos `rls_enabled_no_policy` no schema `private`: tabelas `private.pending_password_resets` e `private.work_order_counters`.

Esses achados informativos não devem ser silenciados adicionando policies permissivas. Revisar se o acesso pretendido continua restrito ao backend e confirmar a exposição do schema privado antes da aprovação G3.

## 6. Primeiro gestor e contas fictícias

- `scripts/bootstrap-first-manager.mjs` é procedimento local; não executar apontando para remoto sem revisão/adaptação e autorização explícita.
- Não criar endpoint público ou rota de bootstrap remoto.
- O primeiro gestor remoto deve ser provisionado por procedimento administrativo controlado, com credencial temporária entregue fora do Git e troca obrigatória no primeiro acesso.
- Nenhuma conta de teste fictícia foi criada nesta fase; nenhuma conta real foi criada.

## 7. Backup, suporte e reversão

### Backup/restauração
1. Definir onde guardar backup e retenção fora do GitHub.
2. Obter dump lógico do PostgreSQL e exportação separada dos objetos do bucket privado `os-fotos`.
3. Não presumir que backup do banco inclui Storage.
4. Restaurar em projeto/ambiente descartável, nunca sobre dados a preservar.
5. Verificar estrutura, contagens de OS/eventos/fotos, login de conta fictícia e abertura de foto.
6. Registrar data, ambiente descartável e resultado sem dados pessoais ou segredos.

O teste de backup/restauração ainda não foi executado.

### Suporte
Definir canal único, responsável e horário/prazo de resposta antes de testes com participantes.

### Reversão
- Frontend: selecionar deploy anterior validado do Pages.
- Banco: priorizar forward-fix compatível; não presumir que migrations antigas são reversíveis.
- Se restauração for necessária, avaliar conjuntamente PostgreSQL, Storage e consistência de referências.
- Até resolver incidente, suspender uso do app e retornar ao processo operacional atual.

## 8. Limites desta configuração

- Plano Free escolhido para homologação inicial, sem upgrade pago autorizado. Reavaliar limites, pausas, backup e custos antes de qualquer uso operacional contínuo.
- Não há domínio próprio configurado; `pages.dev` é endereço temporário de homologação.
- Não há SMTP próprio configurado. Se recuperação por e-mail for necessária, isso precisa ser avaliado e testado separadamente.
- Projeto Supabase e Pages são recursos de homologação. Não reutilizar como produção sem decisão posterior documentada e autorização expressa.
- Não criar OS, contas de usuários reais, setores reais ou fotos operacionais.
- O piloto exige G4; produção tem gate e autorização independentes.

## 9. Handoff

Próxima atividade: completar PT-04, PT-05 e PT-07; definir e executar o procedimento do primeiro gestor/contas fictícias (PT-06); planejar e testar backup/restauração (PT-08). Atualizar esta documentação com evidências reais e parar antes de G2 até revisão do proprietário.
