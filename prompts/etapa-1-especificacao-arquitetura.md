# Etapa 1 — Especificação técnica e arquitetura

## Repositório obrigatório
Trabalhe no repositório GitHub **`polanhero-glitch/OS-ARENA`**: https://github.com/polanhero-glitch/OS-ARENA

Antes de qualquer tarefa:
1. Acesse o repositório remoto conectado e confirme que é exatamente `polanhero-glitch/OS-ARENA`.
2. Use a branch padrão `main` como fonte de verdade.
3. Se estiver trabalhando em um clone local, confirme que o `origin` aponta para esse repositório e sincronize com o `main` remoto antes de ler ou editar.
4. Leia os arquivos diretamente dessa versão atualizada do repositório: `CLAUDE.md`, `docs/16-estado-atual.md`, este prompt e os documentos específicos indicados abaixo.
5. **Não use como fonte principal o histórico desta conversa, memória de outra sessão, cópias antigas ou arquivos locais não sincronizados.**
6. Se não conseguir acessar o repositório ou confirmar a sincronização, pare e informe o bloqueio. Não improvise nem continue usando contexto antigo.

Siga `docs/15-economia-de-tokens.md` para limitar a leitura ao necessário.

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

## Documentos a consultar
Leia `docs/02-escopo-v1.md` e `docs/13-decisoes-e-pendencias.md`. Consulte outros arquivos somente se forem necessários para resolver um requisito específico.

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
Atualize o estado resumido no repositório conectado. Informe apenas: decisões técnicas principais, arquivos alterados, skills efetivamente consultadas, riscos/bloqueios e perguntas que exigem resposta do usuário. Faça commit/push somente após confirmar que está publicando no repositório correto. Pare e aguarde aprovação.