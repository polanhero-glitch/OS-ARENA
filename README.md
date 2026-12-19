# OS ARENA

**Aplicativo de Ordens de Serviço da equipe de manutenção.**  
**Versão do plano:** 2.0  
**Última atualização:** 18/12/2026 (America/Sao_Paulo)  
**Estado:** Etapas 0–6 aprovadas; Etapa 7 em execução. Homologação gratuita configurada, catálogos fictícios e primeiro gestor de teste criados; login e troca obrigatória validados. G2/G3/G4 ainda não liberados.

> Este repositório é a fonte de verdade do projeto. Leia primeiro `CLAUDE.md`, `docs/00-governanca-e-estado.md` e `docs/16-estado-atual.md`.

## Objetivo

PWA instalável para uma equipe de manutenção com 2 gestores e 6 funcionários. A V1 cobre abertura, distribuição, execução, conclusão e consulta dos históricos de OS.

## Decisões confirmadas

1. Somente gestores abrem e distribuem OS por setor.
2. Cada funcionário pertence a exatamente um setor.
3. Funcionários consultam e executam OS do próprio setor.
4. Gestores podem consultar e executar OS de qualquer setor.
5. Não há validação obrigatória do gestor após a conclusão.
6. Há histórico geral e histórico individual por funcionário.
7. A V1 é uma PWA, não um aplicativo nativo.
8. O foco é exclusivamente OS; módulos maiores ficam para o futuro ou outros aplicativos.
9. Checklist, formulário e registro de segurança operacional não fazem parte da V1 (D-017).
10. Desenvolvimento por etapas, com revisão e aprovação explícita; economia de tokens é requisito do processo.

## Stack

- Frontend: React 19, TypeScript, Vite 8, React Router 8.
- Backend: Supabase Auth, PostgreSQL, Storage e Edge Functions.
- PWA: Web App Manifest e Service Worker.
- Homologação: Cloudflare Pages Free + Supabase Free, separados de qualquer futuro projeto de produção.

## Ambiente de homologação

- Frontend: [https://os-arena-homologacao.pages.dev](https://os-arena-homologacao.pages.dev)
- Repositório conectado ao Pages: `polanhero-glitch/OS-ARENA`, branch `main`.
- Build: `npm run build`; saída `dist`.
- Supabase: projeto `os-arena-homologacao`, região São Paulo (`sa-east-1`).
- Auth: cadastro público desligado; Site URL e redirect restritas ao domínio de homologação.
- Edge Function `admin-users`: JWT obrigatório; CORS configurado por segredo para a origem exata do Pages.
- Variáveis públicas do build verificadas como presentes; `VITE_DEMO_MODE=false`. Valores de chaves não são publicados.

O ambiente é exclusivamente de homologação. Não contém autorização para cadastrar funcionários reais, iniciar piloto ou implantar produção. Ver `docs/19-homologacao.md`.

## Executar localmente

Consulte `docs/18-auth-local.md` para o ambiente Supabase local. Com as variáveis locais configuradas:

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
npm run test:e2e   # exige Supabase local (npx supabase start)
```

O lint oficial é **oxlint**. Use somente dados fictícios em desenvolvimento e homologação.

## Documentação principal

- `CLAUDE.md`: instruções permanentes.
- `docs/00-governanca-e-estado.md`: governança e gates.
- `docs/16-estado-atual.md`: estado e handoff atual.
- `docs/10-roadmap.md`: etapas e critérios de aceite.
- `docs/13-decisoes-e-pendencias.md`: decisões e pendências.
- `docs/14-registro-de-decisoes.md`: histórico imutável de decisões.
- `docs/15-economia-de-tokens.md`: processo econômico.
- `docs/19-homologacao.md`: configuração, verificações e runbook da homologação.
- `docs/20-matriz-aparelhos.md`: matriz de testes Android/iOS.
- `prompts/`: instruções por etapa.

## Próximo passo

Antes de G2 (histórico de migrations já reconciliado em 19/12/2026): criar contas fictícias de funcionário por um fluxo autorizado, provar isolamento entre setores (CORS já validado em 19/12/2026), executar smoke autenticado e backup/restauração em ambiente descartável. O plano Supabase Free não inclui backup gerenciado. Disponibilizar aparelhos somente depois dessas verificações. G3 (homologação aprovada) e G4 (piloto) continuam gates separados.

## Privacidade e segurança

O repositório permanece público por decisão do proprietário. Nunca incluir nomes reais de funcionários, credenciais, chaves, tokens, senhas temporárias, dados operacionais reais, fotos internas, segredos ou arquivos `.env`. Usar somente dados fictícios.
