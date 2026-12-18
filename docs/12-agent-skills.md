# 12 — Agent Skills selecionadas

## Pacote inicial selecionado (6)

| Skill | Origem | Uso |
|---|---|---|
| `supabase` | `supabase/agent-skills` | Auth, Storage, RLS, CLI e migrações |
| `supabase-postgres-best-practices` | `supabase/agent-skills` | Modelagem, SQL, índices e políticas |
| `vercel-react-best-practices` | `vercel-labs/agent-skills` | React, desempenho e padrões |
| `frontend-design` | `anthropics/skills` | Direção visual e interface com identidade |
| `web-design-guidelines` | `vercel-labs/agent-skills` | Auditoria visual, acessibilidade e UX |
| `pwa-development` | `alinaqi/maggy` | Manifest, Service Worker, cache e PWA |

## Comandos
```bash
npx skills add supabase/agent-skills@supabase -a claude-code
npx skills add supabase/agent-skills@supabase-postgres-best-practices -a claude-code
npx skills add vercel-labs/agent-skills@vercel-react-best-practices -a claude-code
npx skills add anthropics/skills@frontend-design -a claude-code
npx skills add vercel-labs/agent-skills@web-design-guidelines -a claude-code
npx skills add alinaqi/maggy@pwa-development -a claude-code
```
Conferir sintaxe/origem atuais antes de executar. Instalar localmente no projeto e para Claude Code. Uma por vez ou em sequência verificável.

## Ressalvas
- React Best Practices inclui regras específicas de Next.js; aplicar apenas as compatíveis com React + Vite.
- PWA Development é independente: inspecionar SKILL.md, scripts e dependências antes de executar qualquer coisa.
- Skills não substituem documentação oficial, testes ou revisão de segurança.
- Não usar skills de React Native/Expo/Flutter para a PWA.
- Não instalar duplicatas ou fontes imitadoras de skills oficiais.

## Instalar futuramente, quando necessário
- Vitest: antes de adicionar testes unitários.
- Playwright Best Practices: antes de fluxos E2E.
- Accessibility: se a auditoria de UI precisar de complemento.
- Security and Hardening: antes do piloto, se houver valor adicional.
- Deploy to Vercel: somente se Vercel for escolhida.
- shadcn: somente se Tailwind + shadcn/ui forem aprovados.

## Uso por etapa
Etapa 1: supabase, Postgres, React Best Practices, PWA Development (consulta arquitetural).
Etapa 2: frontend-design, React Best Practices, Web Design Guidelines.
Etapa 3: supabase, Postgres.
Etapa 4–5: supabase, Postgres, React Best Practices.
Etapa 6: Web Design Guidelines, PWA Development e skills de teste/segurança que forem aprovadas.

Consultar somente skills relevantes à tarefa e ler o SKILL.md real. Não afirmar uso sem consultar.