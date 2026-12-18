# Instruções permanentes — OS ARENA

Repositório oficial: **`polanhero-glitch/OS-ARENA`** — https://github.com/polanhero-glitch/OS-ARENA. A branch padrão `main` e seu conteúdo remoto são a fonte de verdade do projeto. Não confundir com outros projetos.

## Leitura obrigatória e econômica
No início de cada sessão:
1. Confirme que está trabalhando no repositório correto (`polanhero-glitch/OS-ARENA`).
2. Se houver clone local, confirme `origin` e sincronize com `main` remoto antes de usar os arquivos.
3. Leia este `CLAUDE.md` e `docs/16-estado-atual.md`.
4. Leia somente os documentos ligados à etapa solicitada.
5. Não use histórico de chat, memória de outra sessão ou cópia local desatualizada como fonte de verdade.
6. Se não conseguir acessar/sincronizar o GitHub, pare e informe o bloqueio.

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
Siga `docs/15-economia-de-tokens.md`:
- Uma sessão nova por etapa principal.
- Leia apenas o contexto necessário.
- Use prompts curtos e referências aos arquivos do repositório.
- Não recapitule todo o projeto nem repita decisões.
- Respostas finais objetivas: resultado, arquivos, testes, pendências e próximo passo.
- Não pule testes essenciais ou verificações de segurança para economizar tokens.

## Segurança e execução
- Nunca grave segredos, tokens, senhas, dados pessoais reais ou arquivos `.env` no Git.
- Não exponha chave `service_role` no frontend.
- Implemente autorização no banco com RLS; ocultar botões não é segurança.
- Não confie em `user_metadata` editável para papéis/privilégios.
- Infraspeak é apenas referência funcional por acesso autorizado. Não extraia código, contorne proteções ou use APIs privadas sem autorização.
- Não crie serviços pagos, banco de produção ou deploy sem autorização.
- Não instale dependências ou skills sem relação clara com a etapa.

## Processo para cada etapa
1. Confirmar repositório e sincronização remota.
2. Ler estado e documentos específicos.
3. Inspecionar o que já existe antes de modificar.
4. Consultar apenas as Agent Skills pertinentes, lendo seu `SKILL.md` real.
5. Executar apenas o escopo aprovado.
6. Rodar verificações proporcionais e reportar evidências.
7. Atualizar `docs/16-estado-atual.md` e registros relevantes.
8. Deixar handoff curto e parar para aprovação.

## Estado inicial
Planejamento documentado. Código funcional ainda não iniciado. Próxima etapa: Etapa 1 — especificação técnica e arquitetura.