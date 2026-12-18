# OS ARENA

**Aplicativo de Ordens de Serviço da equipe de manutenção.**  
**Versão do plano:** 1.7  
**Última atualização:** 17/12/2026  
**Estado:** Etapa 2 aprovada; próxima etapa: banco, autenticação e permissões.

> Este repositório é a fonte de verdade do projeto. Leia primeiro `CLAUDE.md` e `docs/16-estado-atual.md`. Não dependa do histórico do chat para reconstruir decisões.

## Objetivo

Criar uma PWA instalável, simples e profissional para uma equipe de manutenção com 2 gestores e 6 funcionários. A V1 cobre o ciclo de vida das OS: abertura pelos gestores, distribuição por setor, execução pelos funcionários, conclusão e consulta dos históricos.

## Decisões confirmadas

1. Somente gestores abrem e distribuem OS por setor.
2. Cada funcionário pertence a exatamente um setor.
3. Funcionários consultam e executam OS do próprio setor.
4. Gestores também podem executar OS de qualquer setor quando participarem.
5. Não há validação obrigatória do gestor após a conclusão.
6. Há histórico geral e histórico individual por funcionário.
7. A V1 é uma PWA, não um aplicativo nativo.
8. O foco é exclusivamente OS; módulos maiores ficam para o futuro ou outros aplicativos.
9. Desenvolvimento por etapas, com revisão e aprovação explícita.
10. Economia de tokens é requisito de processo: sessões separadas, leitura seletiva e relatórios objetivos.

## Stack

- Frontend: React 19, TypeScript, Vite 8, React Router 8.
- PWA: Web App Manifest e Service Worker.
- Backend planejado: Supabase Auth, PostgreSQL e Storage.

A Etapa 2 criou apenas um protótipo navegável com dados fictícios. Ainda não há backend, autenticação real nem dados persistentes no servidor.

## Executar o protótipo

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
npm run preview
```

O lint atual usa **oxlint**. O protótipo não deve ser usado como sistema operacional real de OS.

## Documentação

- `CLAUDE.md`: instruções permanentes.
- `docs/00-governanca-e-estado.md`: governança e fonte da verdade.
- `docs/02-escopo-v1.md` a `docs/16-estado-atual.md`: escopo, requisitos, arquitetura, segurança, qualidade, roadmap e decisões.
- `prompts/`: prompts por etapa.

## Próximo passo

Etapa 3 — banco, autenticação e permissões. Iniciar em sessão nova, usando o prompt correspondente e seguindo `docs/15-economia-de-tokens.md`. Não configurar produção nem publicar o app sem autorização explícita.

## Privacidade

O repositório permanece público por decisão do usuário. Não incluir nomes reais de funcionários, credenciais, senhas temporárias, dados operacionais reais, fotos internas, segredos ou arquivos `.env`. Antes do piloto, reavaliar a visibilidade do repositório.
