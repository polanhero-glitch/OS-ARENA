# 10 — Roadmap

Cada etapa termina com evidências e aprovação explícita. Não avançar automaticamente.

## Etapa 0 — Plano e governança
**Estado:** concluída. Documentação e decisões iniciais consolidadas.

## Etapa 1 — Especificação técnica e arquitetura
**Estado:** concluída (documental, 17/12/2026).
- Arquitetura React + TypeScript + Vite + PWA + Supabase.
- Telas, navegação, modelo relacional, código de OS, RLS, usuários, setores, categorias, locais e segurança operacional especificados.
**Aceite:** documentação coerente e implementável.

## Etapa 2 — Fundação e sistema visual
**Estado:** **aprovada** em 17/12/2026.
- Projeto Vite/React/TS, estrutura, identidade visual e protótipo navegável de gestor e funcionário.
- Dados fictícios em sessionStorage; sem backend na ocasião.
- Typecheck, oxlint, build e auditoria de interface relatados como aprovados; sem teste em aparelho físico.
- Quatro alertas moderados de dependências transitivas `minimatch/glob` via `workbox-build` permanecem para reavaliação; não fazer downgrade automático.

## Etapa 3 — Banco, autenticação e permissões
**Estado:** **aprovada em 18/12/2026**, com base no relatório de execução do Claude Code e no commit publicado `8b75446bfb7d9d855d0c0fb15cefee85ef72e405`.
- Supabase local, migrations de setores/perfis, RLS/GRANTs e helpers privados.
- Auth real no frontend: login, sessão, logout e troca obrigatória de senha.
- Edge Function `admin-users` e bootstrap local do primeiro gestor.
- Evidências relatadas: 68 testes pgTAP, 21 testes da Edge Function, 32 verificações E2E locais; typecheck, oxlint e build aprovados.
- Sem projeto remoto, deploy, Storage ou implementação de OS.
- Pendências mantidas: quatro alertas moderados `npm audit`; revalidar CORS em ambiente hospedado. Tipos gerados foram adotados na Etapa 4.
**Base da aprovação:** relatório do Claude Code aceito pelo usuário; commit conferido na `main`. Não equivale a auditoria independente linha a linha.

## Etapa 4 — Núcleo das OS
**Estado:** **aprovada em 18/12/2026**, commit `07482931a3734794635b97663933484c824639b8` confirmado na `main`. Evidências relatadas: 132 testes pgTAP, 60 criações paralelas sem duplicidade, E2E local no navegador, typecheck/oxlint/build aprovados. Revisão direcionada do SQL/RPC/RLS e fluxos principais realizada; não equivale a auditoria independente linha a linha. Detalhes e pendências em `docs/16-estado-atual.md`.
- Persistência real das OS: criação por gestor, código único gerado no banco, listas, detalhes, busca e filtros.
- Setor, prioridade, categoria e local; edição administrativa e cancelamento com justificativa.
- Catálogos simples de categorias e locais, se necessários ao formulário, com acesso administrativo.
- RLS, RPCs, constraints, eventos mínimos e testes de isolamento.
**Aceite:** criação concorrente sem código duplicado; regras de acesso comprovadas no banco; lista/detalhe refletem dados reais; histórico básico de eventos.
**Limite:** não implementar execução (iniciar/pausar/retomar/concluir), fotos, materiais, participantes ou Storage — pertencem à Etapa 5.

## Etapa 5 — Execução e históricos
**Estado:** **aprovada em 18/12/2026**, commit `c86405b6b85274d4e00fd69408fb4ce1bf074dcd` confirmado e sincronizado na `main`. Aprovação baseada no relatório e testes apresentados, sem auditoria independente linha a linha de todo o repositório. Em 18/12/2026 o usuário decidiu excluir checklist/formulário/registro de segurança da V1 (P-09 resolvida como não aplicável; D-017); `requires_safety`, `safety_checklist_pending` e `safety_requirement_locked` foram removidos por migration nova. Evidências após o ajuste: 240 testes pgTAP, teste HTTP de Storage 31/31, testes de concorrência, `db lint`, E2E local, typecheck/oxlint/build aprovados. Detalhes em `docs/16-estado-atual.md`.
- Iniciar/pausar/retomar/concluir; cancelamento permanece exclusivo do gestor; reabrir concluída somente gestor com justificativa.
- Diagnóstico, observações, resumo obrigatório do serviço executado e preservação de cada ciclo de conclusão.
- Participantes automáticos por ação e inclusão manual por gestor/participante; histórico individual por participação.
- Materiais informativos (sem estoque) e fotos em Storage privado (máximo 10 por OS, 5 MB por arquivo).
- Checklist e registro de segurança não fazem parte da V1 por decisão expressa do usuário em 18/12/2026. Não reintroduzir esse escopo.
**Aceite:** transições e autorização no banco; conclusão direta; reabertura preservando ciclos; participantes/históricos sem vazamento; materiais/fotos com limites e permissões testados; E2E e build aprovados.

## Etapa 6 — PWA, qualidade e piloto
**Estado:** preparação técnica local/pré-piloto **concluída em 18/12/2026, aguardando revisão** (PWA/conectividade ajustados, E2E Playwright 20/20, pgTAP 240; revisão final `/code-review` + `/security-review` feita com 1 correção). Repositório permanece público por decisão do proprietário. Pendentes: P-13 (aparelhos reais), P-14 (infraestrutura) e piloto. Especificação: `prompts/etapa-6-pwa-qualidade-piloto.md`. Piloto, projeto remoto, hospedagem, domínio, SMTP, produção e deploy exigem autorização específica.
- Manifest, ícones e service worker; testes Android/iOS reais.
- Testes unitários e E2E, revisão de segurança/RLS/Storage.
- Piloto com os oito usuários e correções.
- Definir hospedagem e publicar somente com autorização.
**Aceite:** instalação comprovada, fluxos críticos aprovados, conectividade tratada e segurança revisada.

## Backlog futuro — não incluído na V1

### Possível V2
Ocorrências sem OS, notificações push, offline e sincronização, equipamentos, QR Codes, preventiva, estoque independente, relatórios, mapa/localização hierárquica e manuais.

### Possível V3
Fornecedores, calendário avançado, aprovações especiais, integrações, indicadores preditivos e IA quando houver caso de uso real.

Backlog não equivale a aprovação. Não presumir que todos os módulos devem entrar no OS ARENA.


## Etapa 7 — Homologação e preparação do pré-piloto

**Estado:** especificação aprovada; Fase A documental concluída; G1 autorizado e infraestrutura gratuita de homologação configurada. A Etapa 7 ainda não foi concluída.

- Frontend de homologação: Cloudflare Pages Free — https://os-arena-homologacao.pages.dev.
- Backend: Supabase Free, projeto exclusivo `os-arena-homologacao`, região `sa-east-1`.
- Auth: cadastro público desligado; URLs restritas ao domínio da homologação.
- Edge Function `admin-users`: CORS configurado para a origem exata do Pages; testes positivos/negativos de CORS ainda pendentes.
- PT-01..PT-03 concluídos; PT-04, PT-05 e PT-07 parciais; PT-06 e PT-08 não executados.
- G2 não liberado; G3 não aprovado; G4 (piloto) não autorizado.
- Escopo detalhado e critérios em `prompts/etapa-7-homologacao-pre-piloto.md`; runbook em `docs/19-homologacao.md`; matriz em `docs/20-matriz-aparelhos.md`.


### Atualização de execução — homologação
O seed fictício foi aplicado no projeto de homologação e um único gestor fictício foi provisionado. Login, redirecionamento à troca obrigatória e logout passaram. G2 permanece bloqueado por: reconciliação do histórico remoto de migrations, contas fictícias de funcionários, teste remoto de isolamento, preflight CORS e backup/restauração manual (Supabase Free não oferece backup gerenciado). Ver `docs/19-homologacao.md`.
