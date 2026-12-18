# Instruções permanentes — OS ARENA

Este repositório é a fonte de verdade do projeto. O projeto chama-se **OS ARENA** e é independente de quaisquer outros projetos do usuário.

## Leitura obrigatória e econômica
No início de cada sessão:
1. Este arquivo é a regra permanente.
2. Leia `docs/16-estado-atual.md`.
3. Leia `docs/00-governanca-e-estado.md` somente quando precisar das regras de processo.
4. Leia apenas os documentos ligados à etapa solicitada. Não releia todo o repositório sem necessidade.
5. Consulte `docs/13-decisoes-e-pendencias.md` quando uma decisão ou dependência estiver envolvida.

## Produto em uma frase
PWA interna e simples para 2 gestores abrirem e distribuírem ordens de serviço por setor e 6 funcionários executarem, registrarem e concluírem essas OS, com histórico geral e histórico individual por funcionário.

## Decisões que não podem ser alteradas silenciosamente
- PWA instalável, não React Native nem aplicativo nativo na V1.
- Stack de referência: React + TypeScript + Vite + Supabase; validar na Etapa 1.
- Somente gestores abrem e distribuem OS.
- A distribuição é por setor, não por técnico individual.
- Funcionários autorizados do setor executam as ordens.
- Não existe aprovação obrigatória do gestor após a conclusão.
- Manter histórico geral de OS e histórico individual por funcionário.
- Não criar trilha complexa de todas as alterações.
- V1 focada exclusivamente em ordens de serviço; módulos amplos ficam no backlog ou podem virar outros apps.
- Desenvolvimento por etapas; não iniciar etapa seguinte sem aprovação.

## Economia de tokens — obrigatório
Siga `docs/15-economia-de-tokens.md`. Em resumo:
- Use sessões separadas por etapa, não uma conversa interminável.
- Não peça nem produza recapitulacões extensas.
- Leia somente o contexto necessário para a tarefa.
- Use o estado resumido em `docs/16-estado-atual.md`.
- Prompts devem apontar para documentos do repositório em vez de copiar o plano inteiro.
- Prefira respostas curtas com arquivos alterados, testes/evidências, pendências e próximo passo.
- Não repita conteúdo já documentado nem faça pesquisas amplas sem necessidade.

## Segurança e execução
- Nunca grave segredos, tokens, senhas, dados pessoais reais ou arquivos `.env` no Git.
- Não exponha chave `service_role` no frontend.
- Implemente autorização no banco com RLS; ocultar botões não é segurança.
- Não confie em `user_metadata` editável para papéis/privilégios.
- Infraspeak é apenas referência funcional por acesso autorizado. Não extraia código, não contorne proteções e não use APIs privadas sem autorização.
- Não crie serviços pagos, banco de produção ou deploy sem autorização.
- Não instale dependências ou skills sem relação clara com a etapa.

## Processo para cada etapa
1. Ler estado e documentos específicos.
2. Confirmar em uma frase o objetivo e o limite da etapa.
3. Inspecionar o que já existe antes de modificar.
4. Consultar apenas as Agent Skills pertinentes, lendo seu `SKILL.md` real.
5. Executar apenas o escopo aprovado.
6. Rodar verificações proporcionais e reportar evidências.
7. Atualizar `docs/16-estado-atual.md`, `docs/00-governanca-e-estado.md` e `docs/14-registro-de-decisoes.md` somente quando houver mudança relevante.
8. Deixar um handoff curto e parar para aprovação.

## Estado inicial
Planejamento documentado. Código funcional ainda não iniciado. Próxima etapa: Etapa 1 — especificação técnica e arquitetura.