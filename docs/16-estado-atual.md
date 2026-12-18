# Estado atual — OS ARENA

**Atualizado:** 17/12/2026  
**Versão do plano:** 1.6  
**Etapa atual:** Etapa 2 concluída — **aguardando aprovação**. Não iniciar Etapa 3 sem aprovação.  
**Implementação:** protótipo navegável (frontend) com dados fictícios; sem backend.

## Etapa 2 — resultado
- React 19 + TypeScript strict + Vite 8 + React Router 8 + vite-plugin-pwa (manifest, ícones próprios, shell sem escrita offline).
- Telas: login demo, início, lista/filtros, nova/editar OS, detalhe com iniciar/pausar/retomar/concluir (diagnóstico, fotos e materiais simulados), perfil + histórico individual, setores, usuários, categorias, locais.
- Seletor "Ver como" (gestor/funcionário) é só protótipo, **não** é controle de segurança. Estado demo em `sessionStorage`.
- Verificações: `npm run typecheck`, `npm run lint` (oxlint), `npm run build` OK; auditoria Web Design Guidelines; navegador interno em desktop e 375×812. Sem teste em aparelho físico.

## Pendências
- Decidir oxlint (adotado) vs. ESLint de `docs/11`; dependências adiadas: TanStack Query, react-hook-form, zod, supabase-js.
- `npm audit`: 4 moderadas (minimatch via workbox-build, só build); correção exige downgrade.
- Nomes reais de setores, categorias, locais, prioridades, checklist final, dispositivos, hospedagem/SMTP.

## Próxima etapa
Etapa 3 (backend Supabase/RLS) — somente após aprovação, em sessão nova, seguindo `docs/15-economia-de-tokens.md`.
