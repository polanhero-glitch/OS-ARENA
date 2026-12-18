# Instruções permanentes — OS ARENA

Repositório oficial: **`polanhero-glitch/OS-ARENA`** — https://github.com/polanhero-glitch/OS-ARENA. A branch padrão `main` e seu conteúdo remoto são a fonte de verdade. Não confundir com outros projetos.

## Leitura obrigatória e econômica
No início de cada sessão:
1. Confirme o repositório e o remoto `origin`.
2. Sincronize com `origin/main` antes de usar arquivos locais.
3. Leia este arquivo e `docs/16-estado-atual.md`.
4. Leia somente os documentos ligados à etapa solicitada.
5. Se não conseguir acessar/sincronizar o GitHub, pare e informe o bloqueio.

## Produto
PWA interna para 2 gestores abrirem e distribuírem OS por setor e 6 funcionários executarem, registrarem e concluírem essas OS, com histórico geral e individual.

## Decisões que não podem ser alteradas silenciosamente
- PWA instalável; não React Native nem app nativo na V1.
- React + TypeScript + Vite + Supabase.
- Somente gestores abrem e distribuem OS.
- Cada funcionário pertence a um único setor.
- Funcionários acessam OS do próprio setor; gestores ativos podem consultar/atuar em todos os setores.
- Não existe aprovação obrigatória do gestor após conclusão.
- V1 focada em ordens de serviço; módulos amplos ficam no backlog ou podem virar outros apps.
- Desenvolvimento por etapas; não iniciar etapa seguinte sem aprovação explícita.

## Economia de tokens
Siga `docs/15-economia-de-tokens.md`: sessão nova por etapa, contexto seletivo, sem recapitular todo o projeto e respostas finais objetivas. Não pule testes essenciais ou verificações de segurança.

## Segurança e execução
- Nunca grave segredos, tokens, senhas, dados pessoais reais ou arquivos `.env` no Git.
- Não exponha chave `service_role` no frontend.
- Implemente autorização no banco com RLS; ocultar botões não é segurança.
- Não confie em `user_metadata` editável para papéis/privilégios.
- Repositório público por decisão do usuário: usar somente dados fictícios.
- Não crie serviços pagos, projeto remoto, banco de produção ou deploy sem autorização.
- Não instale dependências ou skills sem relação clara com a etapa.

## Processo por etapa
1. Confirmar repositório e sincronização.
2. Ler estado e documentos específicos.
3. Inspecionar o que já existe antes de modificar.
4. Consultar somente Agent Skills pertinentes, lendo o `SKILL.md` real.
5. Executar exclusivamente o escopo aprovado.
6. Rodar verificações proporcionais e relatar evidências reais.
7. Atualizar `docs/16-estado-atual.md` e registros relevantes.
8. Fazer commit na `main` somente conforme instrução da etapa; sem deploy.
9. Parar para revisão/aprovação antes de avançar.

## Estado
Etapas 0–5 aprovadas. Etapa 5 foi publicada e aprovada em 18/12/2026; commit final `c86405b6b85274d4e00fd69408fb4ce1bf074dcd`. A decisão D-017 excluiu checklist/formulário/registro de segurança da V1 e resolveu P-09 como não aplicável. Não reintroduzir esse escopo. Etapa 6: preparação técnica local/pré-piloto concluída em 18/12/2026 e aguardando revisão; revisão final (`/code-review` + `/security-review`) feita em 18/12/2026; P-13 (aparelhos reais), P-14 (infraestrutura) e piloto pendentes. Visibilidade decidida: repositório permanece público por decisão do proprietário (não autoriza versionar segredos, credenciais, dados reais de funcionários ou senhas temporárias). Não criar projeto remoto, iniciar piloto com usuários reais, configurar hospedagem/domínio/SMTP nem fazer produção/deploy sem autorização específica. Detalhes em `docs/16-estado-atual.md`.