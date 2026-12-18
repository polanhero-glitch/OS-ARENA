# Etapa 1 — Especificação técnica e arquitetura

Leia `CLAUDE.md`, `docs/16-estado-atual.md`, `docs/02-escopo-v1.md`, `docs/13-decisoes-e-pendencias.md` e somente os documentos adicionais necessários. Siga `docs/15-economia-de-tokens.md`.

## Objetivo
Fechar uma especificação técnica implementável para o OS ARENA. Esta etapa é documental: **não programar**.

## Trabalho
- Validar React + TypeScript + Vite + PWA + Supabase com documentação oficial atual.
- Definir telas, navegação, campos, validações e fluxos.
- Fechar permissões e acesso por setor.
- Modelar tabelas, relações, constraints, índices e RLS.
- Definir geração segura do código único da OS no banco.
- Definir Auth, gestão de usuários, Storage e regras para fotos.
- Fechar status/transições, execução, participantes e histórico individual.
- Especificar segurança operacional simples e proporcional.
- Definir testes e estrutura técnica do futuro projeto.
- Separar decisões já confirmadas de dúvidas que realmente precisam do usuário.

## Skills
As seis skills selecionadas já foram baixadas pelo usuário. Não reinstale nem pesquise outras. Consulte apenas as instruções reais (SKILL.md) pertinentes à Etapa 1 — principalmente Supabase, Postgres, React Best Practices e PWA Development. Use Frontend Design/Web Design Guidelines apenas se forem realmente necessárias agora; podem ser reservadas para a etapa visual. Aplique somente regras compatíveis com React + Vite, não Next.js.

## Entregáveis
Atualizar os documentos existentes:
- `docs/02-escopo-v1.md`
- `docs/03-requisitos-funcionais.md`
- `docs/04-fluxos-e-telas.md`
- `docs/05-perfis-e-permissoes.md`
- `docs/06-dados-e-modelo-conceitual.md`
- `docs/07-arquitetura-tecnica.md`
- `docs/08-seguranca-e-privacidade.md`
- `docs/11-qualidade-e-testes.md`
- `docs/13-decisoes-e-pendencias.md`
- `docs/16-estado-atual.md`

## Restrições
- Não criar telas, componentes, banco, migrations ou funcionalidades.
- Não configurar serviços pagos nem produção.
- Não instalar dependências ou skills.
- Não alterar decisões confirmadas sem registrar motivo e pedir aprovação.
- Não avançar para a Etapa 2.
- Não repetir no chat o conteúdo dos documentos.

## Encerramento
Atualize o estado resumido. Informe apenas: decisões técnicas principais, arquivos alterados, skills efetivamente consultadas, riscos/bloqueios e perguntas que exigem resposta do usuário. Pare e aguarde aprovação.