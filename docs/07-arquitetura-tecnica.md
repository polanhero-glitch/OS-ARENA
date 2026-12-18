# 07 — Arquitetura técnica

## Stack validada (docs oficiais, 17/12/2026)
| Camada | Escolha | Observação |
|---|---|---|
| UI | React 19.3 + TypeScript (strict) | SPA, sem SSR/Next.js |
| Build | Vite 8 | conferir requisito de Node LTS ao criar o projeto |
| PWA | vite-plugin-pwa 2 (Workbox) | `registerType: 'prompt'` (não recarregar no meio de um formulário) |
| Rotas | React Router (modo biblioteca) | lazy por rota |
| Dados do servidor | TanStack Query + supabase-js | cache, deduplicação, refetch ao focar |
| Formulários | react-hook-form + zod | mesmos limites do banco |
| Backend | Supabase: Auth, Postgres, Storage, 1 Edge Function | Realtime fora da V1 |

Versões exatas fixadas (lockfile) na Etapa 2. Nenhuma dependência instalada nesta etapa.

## Visão lógica
PWA (React/Vite, hospedagem estática HTTPS) → supabase-js com **chave publicável** `sb_publishable_…` → Data API (PostgREST) com RLS · RPCs de transição · Storage (bucket privado) · Edge Function `admin-users` (usa chave secreta `sb_secret_…`, nunca no frontend).

Pontos validados:
- As chaves legadas `anon`/`service_role` serão descontinuadas no início de 2027: usar somente publicável/secreta.
- Tabelas novas **não são expostas automaticamente** na Data API (regra de 2026): cada tabela/RPC precisa de `GRANT` explícito a `authenticated` + RLS. `anon` não recebe nenhum grant.
- URLs assinadas do Storage exigem expiração (dez/2026); usar `createSignedUrl` com 1 h.

## Autorização
- Papel/setor/ativo lidos de `profiles`/`user_sectors` por funções auxiliares no schema `private` (não exposto): `private.is_active()`, `private.is_manager()`, `private.can_access_wo(wo_id)`, `private.in_sector(sector_id)`. São `SECURITY DEFINER`, `stable`, `search_path=''`, usam `(select auth.uid())`, `EXECUTE` revogado de `PUBLIC`/`anon` e concedido só a `authenticated`.
- **Não** usar Custom Access Token Hook na V1: claims no JWT ficam desatualizadas até o refresh, e desativação/mudança de setor precisa valer na hora. Com 8 usuários, a consulta por política é barata (índices nas PKs).

## Gestão de usuários
Edge Function `admin-users` (Deno): valida JWT, confirma que o chamador é gestor ativo, e executa `create`, `update` (nome, papel, setores), `deactivate` (profile `active=false` + ban no Auth + sign-out global), `reactivate`. Criação: convite por e-mail ou senha temporária **[P-16]**. Envio de e-mail em produção exige SMTP próprio (o SMTP padrão do Supabase é limitado e só para testes) — decidir junto com hospedagem **[P-14]**.

## Storage
Bucket privado `os-fotos`, `file_size_limit` 5 MB, `allowed_mime_types` jpeg/png/webp. Caminho `{work_order_id}/{attachment_id}.{ext}`. Políticas em `storage.objects` usam `private.can_access_wo(((storage.foldername(name))[1])::uuid)` para select/insert e autoria/gestor para delete; sem update (sem upsert). Ordem: upload → insert em `work_order_attachments`; se o insert falhar, o cliente remove o arquivo.

## PWA (online-first)
- Manifest: name "OS ARENA", short_name, `display: standalone`, `start_url: /`, ícones 192/512 + maskable, `theme_color`; meta tags Apple para iOS.
- Service Worker: precache só do app shell; requisições ao Supabase em **NetworkOnly** (dados sensíveis e sempre atuais; nada de cache de API ou fotos); fallback de navegação para `index.html`.
- Aviso "nova versão" com botão Atualizar; detecção `online/offline`.
- Atualização de dados: refetch ao focar janela e a cada 60 s nas listas ativas.

## Estrutura do futuro projeto
```
src/
  app/            # roteador, providers, layout, guarda de rota
  features/
    auth/  work-orders/  users/  sectors/  catalog/  profile/
  components/     # UI genérica
  lib/            # supabase client, query client, datas, erros
  types/database.ts  # gerado por `supabase gen types`
supabase/
  migrations/  tests/ (pgTAP)  functions/admin-users/  seed.sql (dados fictícios)
e2e/              # Playwright
```
Imports diretos (sem barrel files); código pesado (compressão de imagem) carregado sob demanda — regras do React Best Practices compatíveis com Vite.

## Ambientes
Desenvolvimento com Supabase local (CLI/Docker); projeto remoto de piloto somente com autorização. `.env.local` com URL e chave publicável, fora do Git; `.env.example` sem valores.

## Hospedagem
Qualquer hospedagem estática com HTTPS (Vercel, Netlify, Cloudflare Pages) atende. Decisão e conta **[P-14]**. Risco: projetos Supabase gratuitos podem ser pausados por inatividade — verificar plano antes do piloto.

## Não fazer
Sem produção, serviços pagos, domínio ou deploy sem autorização. Sem microserviços, Realtime, push ou offline na V1.
