# OS ARENA

**Plano mestre do aplicativo de Ordens de Serviço da equipe de manutenção.**  
**Versão da documentação:** 1.1  
**Última atualização:** 17/12/2026  
**Estado:** planejamento consolidado; implementação ainda não iniciada.

> Este repositório é a fonte de verdade do projeto. Leia primeiro `CLAUDE.md` e `docs/00-governanca-e-estado.md`. Não dependa do histórico do chat para reconstruir decisões.

## Objetivo

Criar uma PWA instalável, simples e profissional para organizar ordens de serviço de uma equipe de manutenção com 2 gestores e 6 funcionários. A aplicação será acessada por HTTPS e adicionada à tela inicial dos celulares. O foco da V1 é o ciclo de vida das OS: abertura pelos gestores, distribuição por setor, execução pelos funcionários, conclusão e consulta dos históricos.

## Decisões confirmadas

1. Nome: **OS ARENA**.
2. Equipe inicial: 2 gestores e 6 funcionários.
3. Somente gestores abrem e distribuem OS.
4. Distribuição por **setor**, não por técnico individual.
5. Funcionários autorizados do setor consultam e executam as OS destinadas ao setor.
6. Não haverá validação obrigatória do gestor depois da conclusão.
7. Haverá histórico geral de OS e histórico individual dos funcionários, mostrando as OS em que participaram/atuaram.
8. Não será criado um histórico complexo de cada clique ou alteração.
9. A primeira versão será PWA, não aplicativo nativo.
10. O foco é exclusivamente OS. Estoque, preventiva, equipamentos, QR Code, mapa e módulos grandes ficam para o futuro ou outros aplicativos.
11. O código de OS será automático e único; formato final será validado na Etapa 1.
12. Desenvolvimento por etapas, com revisão e aprovação explícita antes de avançar.
13. **Economia de tokens é requisito de processo:** sessões separadas por etapa, prompts curtos, contexto seletivo e relatórios objetivos.

## Stack de referência

- React + TypeScript + Vite.
- PWA (Web App Manifest e Service Worker).
- Supabase Auth.
- Supabase PostgreSQL.
- Supabase Storage.

A stack é uma direção de arquitetura a validar na Etapa 1. Não há autorização para criar infraestrutura de produção, contratar serviços ou fazer deploy sem aprovação.

## Documentos

| Arquivo | Finalidade |
|---|---|
| `CLAUDE.md` | Instruções permanentes para Claude Code. |
| `docs/00-governanca-e-estado.md` | Fonte da verdade, estado, fluxo de trabalho e economia de tokens. |
| `docs/01-visao-do-produto.md` | Problema, público, princípios e sucesso. |
| `docs/02-escopo-v1.md` | Escopo incluído/excluído na primeira versão. |
| `docs/03-requisitos-funcionais.md` | Requisitos por funcionalidade. |
| `docs/04-fluxos-e-telas.md` | Navegação e jornadas dos perfis. |
| `docs/05-perfis-e-permissoes.md` | Gestor, funcionário e regras de acesso. |
| `docs/06-dados-e-modelo-conceitual.md` | Entidades e relacionamentos propostos. |
| `docs/07-arquitetura-tecnica.md` | Frontend, PWA, backend e hospedagem. |
| `docs/08-seguranca-e-privacidade.md` | Autenticação, RLS, armazenamento e segredos. |
| `docs/09-pwa-e-experiencia-mobile.md` | Instalação, câmera, conectividade e UX mobile. |
| `docs/10-roadmap.md` | Etapas atuais e backlog futuro. |
| `docs/11-qualidade-e-testes.md` | Testes, auditorias e critérios de aceite. |
| `docs/12-agent-skills.md` | Skills selecionadas e quando usar. |
| `docs/13-decisoes-e-pendencias.md` | Decisões confirmadas e perguntas em aberto. |
| `docs/14-registro-de-decisoes.md` | Histórico cronológico das decisões. |
| `docs/15-economia-de-tokens.md` | Protocolo obrigatório para economizar tokens. |
| `docs/16-estado-atual.md` | Resumo curto para iniciar cada nova sessão. |
| `prompts/etapa-1-especificacao-arquitetura.md` | Prompt da primeira etapa. |
| `prompts/instalar-skills-selecionadas.md` | Prompt curto para instalar skills aprovadas. |
| `prompts/iniciar-nova-sessao.md` | Prompt curto reutilizável por etapa. |

## Protótipo (Etapa 2)

Protótipo navegável com dados fictícios, sem backend nem autenticação real.

```
npm install
npm run dev        # desenvolvimento
npm run typecheck && npm run lint && npm run build
npm run preview    # serve o build com o service worker
```

## Próximo passo

Etapa 2 aguardando aprovação. A Etapa 3 (banco, autenticação e permissões) só começa após aprovação, em sessão nova. Ver `docs/16-estado-atual.md`.

## Privacidade

Este repositório contém o planejamento de um sistema interno. Recomenda-se mantê-lo **privado**. Não incluir nomes de funcionários, credenciais, dados operacionais reais, segredos ou arquivos `.env`.
