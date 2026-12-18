# Etapa 1 — Especificação técnica e arquitetura

Leia `CLAUDE.md`, `docs/16-estado-atual.md`, `docs/02-escopo-v1.md`, `docs/13-decisoes-e-pendencias.md` e os documentos relevantes. Siga a política de economia de tokens em `docs/15-economia-de-tokens.md`.

## Objetivo
Transformar o plano de produto em especificação técnica implementável, sem começar a programação.

## Investigar e decidir tecnicamente
- Validar React + TypeScript + Vite + PWA + Supabase com documentação oficial atual.
- Definir telas, navegação, campos e validações.
- Definir matriz de permissões e comportamento por setor.
- Modelar tabelas, relações, constraints, índices e RLS.
- Definir geração segura do código da OS no banco.
- Definir Auth, fluxo de criação/desativação de usuários e Storage.
- Definir estados/transições e regras de execução.
- Definir campos e checklist de segurança operacional proporcionais.
- Definir estratégia de testes e estrutura do projeto.
- Identificar decisões que realmente precisam de resposta do usuário.

## Entregáveis
Atualizar/criar:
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
- Não criar telas, componentes ou funcionalidades.
- Não criar banco de produção nem configurar serviços pagos.
- Não instalar dependências sem necessidade.
- Não alterar decisões confirmadas silenciosamente.
- Não avançar para a Etapa 2.
- Não despejar no chat o conteúdo integral dos documentos.

## Aprovação
Entregar resumo curto das decisões técnicas, arquivos alterados, riscos e perguntas bloqueadoras. Aguardar revisão/aprovação do usuário.