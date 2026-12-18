# 07 — Arquitetura técnica

## Stack validada
| Camada | Escolha | Observação |
|---|---|---|
| UI | React 19.3 + TypeScript strict | SPA, sem SSR/Next.js |
| Build | Vite 8 | Node.js 20.19+ ou 22.12+; escolher versão LTS compatível e fixar |
| PWA | vite-plugin-pwa 2 (Workbox) | `registerType: 'prompt'` |
| Rotas | React Router | lazy por rota |
| Dados | TanStack Query + supabase-js | cache, deduplicação e refetch ao focar |
| Formulários | react-hook-form + zod | limites alinhados ao banco |
| Backend | Supabase Auth, Postgres, Storage e Edge Function | Realtime fora da V1 |

Versões exatas serão fixadas no lockfile da Etapa 2. Nenhuma dependência foi instalada na Etapa 1.

## Visão lógica
PWA → supabase-js com chave publicável `sb_publishable_…` → Data API/PostgREST com RLS, RPCs e Storage privado. Edge Function `admin-users` usa chave secreta somente no servidor.

- Chave pública pode estar no frontend; não é segredo, e o acesso é limitado por grants/RLS.
- Chave secreta nunca vai ao frontend, Git ou logs.
- Tabelas/RPCs precisam de GRANT explícito a `authenticated` e RLS apropriada; `anon` sem acesso.
- Não usar `user_metadata` para autorização.
- Funções `SECURITY DEFINER` restritas e justificadas, com schema `private`, `search_path=''`, verificação do ator e EXECUTE revogado de PUBLIC/anon.

## Autorização
- Perfil confiável em `profiles`; setor em `profiles.sector_id` (um único setor por funcionário).
- `private.is_active()`, `private.is_manager()`, `private.can_access_wo(wo_id)` e `private.in_sector(sector_id)`.
- Gestor ativo pode consultar e executar OS de qualquer setor.
- Funcionário ativo acessa OS apenas quando `work_orders.sector_id = profiles.sector_id`.
- Funcionário consulta apenas o próprio perfil/histórico. Para seleção de participantes, disponibilizar RPC/projeção mínima que retorne somente ID e nome de colegas ativos elegíveis; não liberar SELECT geral de profiles.
- Sem Custom Access Token Hook: mudanças de setor/atividade devem valer imediatamente.

## Gestão de usuários
Edge Function `admin-users` (Deno) valida JWT e confirma gestor ativo; operações create/update/deactivate/reactivate. Criação inicial usa senha temporária gerada no servidor e exige troca no primeiro login (`must_change_password=true`). Gestor pode emitir nova senha temporária em caso de perda; não depender de SMTP na V1. Edge Function nunca retorna nem registra segredo permanente. Usuário não acessa rotas do app até trocar a senha.

### Bootstrap inicial
Antes de existir gestor, executar procedimento único pelo responsável do projeto em ambiente confiável (Dashboard/CLI/script local protegido com segredo carregado por variável de ambiente). Criar primeira conta Auth e seu profile com papel gestor. Depois, o primeiro gestor cria o segundo gestor pela Edge Function. Sem endpoint público de bootstrap e sem segredo em arquivos versionados. O procedimento exato será documentado na etapa de configuração Supabase.

## Storage
Bucket privado `os-fotos`, máximo 5 MB, JPEG/PNG/WebP. Reserva de metadado `pending` antes do upload; trigger serializa a contagem (máximo 10 por OS) bloqueando a OS pai; Storage INSERT só aceita caminho com reserva correspondente; após sucesso status vira `ready`; leitura somente ready. Falhas limpam reserva/objeto de forma consistente. URLs assinadas com expiração de 1 h. Não permitir upsert.

## PWA (online-first)
Manifest próprio, `display: standalone`, ícones 192/512 + maskable e metatags Apple. Service Worker precacheia apenas app shell; chamadas Supabase em NetworkOnly (nada de cache de dados ou fotos). Atualização com aviso/botão; detecção offline. Dados dependem de internet.

## Estrutura do futuro projeto
```
src/
  app/
  features/ auth/ work-orders/ users/ sectors/ catalog/ profile/
  components/
  lib/
  types/database.ts
supabase/
  migrations/ tests/ functions/admin-users/ seed.sql
e2e/
```

## Ambiente e hospedagem
Desenvolvimento com Supabase local/CLI/Docker. Projeto remoto de piloto somente com autorização. `.env.local` fora do Git; `.env.example` sem valores. Hospedagem estática HTTPS a escolher depois; Vercel, Netlify e Cloudflare Pages são candidatas. Sem produção, serviços pagos, domínio ou deploy sem autorização.
