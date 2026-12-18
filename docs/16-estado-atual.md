# Estado atual — OS ARENA

**Atualizado:** 18/12/2026  
**Versão do plano:** 1.9  
**Etapa atual:** Etapa 3 executada localmente; **aguardando revisão e aprovação**.  
**Implementação:** Supabase local (setores, perfis, Auth, RLS, Edge Function `admin-users`) + frontend com login real; OS ainda com dados fictícios.

## Etapa 2 — revisão e aprovação
Aprovada após revisão do commit `e230e21`.
- React 19 + TypeScript strict + Vite 8 + React Router 8 + vite-plugin-pwa.
- Protótipo navegável de gestor e funcionário, com fluxos de OS, perfis, históricos e cadastros.
- Dados fictícios em `sessionStorage`; sem backend nem autenticação real.
- Typecheck, oxlint, build e auditoria de interface relatados como aprovados.
- Sem teste em aparelho físico.
- Oxlint adotado como lint oficial; README e documentação alinhados.
- Quatro alertas moderados de `minimatch` transitivo de `workbox-build` seguem pendentes de reavaliação com saída completa do `npm audit`; sem downgrade automático.

## Etapa 3 — execução (aguardando revisão)
Guia local: [`docs/18-auth-local.md`](18-auth-local.md). Nada remoto: sem `supabase link`, `db push` ou deploy.
- Migration `supabase/migrations/20261218030856_auth_profiles_sectors.sql`: `sectors`, `profiles`, helpers em schema `private`, RLS/GRANTs, RPCs administrativas só para `service_role`, `bootstrap_first_manager`.
- Edge Function `supabase/functions/admin-users` (criar, editar, desativar, reativar, redefinir senha), só para gestor ativo sem troca pendente.
- Bootstrap do primeiro gestor: `scripts/bootstrap-first-manager.mjs`, somente localhost; sem rota/endpoint público.
- Frontend: `@supabase/supabase-js` com chave publicável; login, troca obrigatória de senha, restauração de sessão e logout reais; papel/setor vindos de `profiles` (não de `user_metadata`). Modo "Ver como" e simulação removidos do build.
- Ambiente: WSL2 + Docker Desktop instalados; Supabase CLI 3.7.0 (devDependency), Postgres 17. A "nova stack local" experimental sugerida pela CLI **não** foi adotada.

### Evidências (executadas em 18/12/2026)
- `npx supabase db reset`: OK. `npx supabase test db` (pgTAP): 3 arquivos, 68 testes, PASS.
- `npx supabase db advisors --level info`: só 1 INFO intencional (`rls_enabled_no_policy` em `private.pending_password_resets`, tabela privada deny-all).
- `deno test` da Edge Function: 21 testes OK.
- E2E local (Auth + REST + Edge Function): 32/32 OK — bootstrap, troca obrigatória, 401/403/405, criação/duplicidade/setor obrigatório, isolamento do funcionário, desativação invalida sessão, reativação, reset de senha. Consulta de órfãos: 0.
- Navegador (dev local): credencial inválida com mensagem, troca obrigatória bloqueando rotas, validação de senha curta, sessão restaurada após recarregar, logout limpando sessão.
- `typecheck`, `oxlint` (0 avisos) e `build` OK; sem chave secreta em `src`/`dist`.

## Riscos/pendências
- `npm audit`: 4 moderados (`minimatch`/`glob` via `workbox-build` ← `vite-plugin-pwa`); única correção é `--force` com downgrade quebrando — mantido pendente.
- CORS local: o gateway Kong local responde preflight com `*`; a lista de origens da função é validada em `deno test` e deve ser revalidada em ambiente hospedado.
- Tipos gerados (`supabase gen types`) ainda não adotados; avaliar na Etapa 4.
- TanStack Query, react-hook-form e zod continuam adiados até necessidade demonstrada.
- Nomes reais de setores, categorias, locais, prioridades, checklist final, dispositivos, hospedagem e SMTP continuam pendentes; usar dados fictícios.
- Repositório permanece público por decisão do usuário. Não inserir segredos, dados reais, fotos operacionais ou senhas temporárias.

## Próximo passo
Revisão da Etapa 3 pelo usuário. Não iniciar a Etapa 4 sem aprovação explícita.

## Regras
Confirmar e sincronizar `polanhero-glitch/OS-ARENA` antes de trabalhar. Ler somente contexto necessário. Seguir `docs/15-economia-de-tokens.md`. Não avançar para a próxima etapa sem aprovação.
