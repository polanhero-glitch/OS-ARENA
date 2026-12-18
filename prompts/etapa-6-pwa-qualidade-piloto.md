# Etapa 6 — PWA, qualidade e preparação para piloto

**Repositório:** `polanhero-glitch/OS-ARENA`  
**Branch:** `main`  
**Autorização:** em 18/12/2026 o usuário disse “vamos para a 6”. Isso autoriza a preparação técnica local/pré-piloto descrita aqui.  
**Estado:** planejamento e implementação local autorizados; **piloto, projeto Supabase remoto, hospedagem, domínio, SMTP, produção e deploy NÃO estão autorizados**.  
**Parada obrigatória:** concluir apenas a preparação técnica local; documentar o que ficou dependente de aparelho físico ou infraestrutura; fazer commit na `main` conforme esta etapa; parar para revisão. Não iniciar piloto ou deploy.

## 1. Fonte da verdade e preparação econômica

1. Inicie uma sessão nova do Claude Code, dedicada exclusivamente à Etapa 6.
2. Confirme repositório `polanhero-glitch/OS-ARENA`, remoto `origin`, branch `main` e `git status`.
3. Faça `fetch` e sincronize com `origin/main`, preservando alterações locais. Não use `reset --hard`, force push ou comandos destrutivos.
4. Leia obrigatoriamente `CLAUDE.md`, `docs/16-estado-atual.md`, este arquivo e `docs/15-economia-de-tokens.md`.
5. Consulte apenas os trechos necessários de `docs/07-arquitetura-tecnica.md`, `docs/08-seguranca-e-privacidade.md`, `docs/11-qualidade-e-testes.md`, `docs/13-decisoes-e-pendencias.md` e `docs/02-escopo-v1.md`.
6. Inspecione a configuração PWA e as ferramentas de teste existentes antes de alterá-las. Não presuma que recursos descritos em documentação já estejam instalados.
7. Pare e informe divergência relevante ou commit remoto inesperado; não sobrescreva trabalho local.

## 2. Skills

Leia os arquivos `SKILL.md` reais das skills já instaladas e pertinentes:
- `pwa-development`: manifest, service worker, instalação, atualização, cache e conectividade.
- `web-design-guidelines`: acessibilidade, navegação, teclado, responsividade e formulários.
- `frontend-design`: consistência visual e experiência móvel/desktop.
- `vercel-react-best-practices` ou `react-best-practices`: escolha a disponível, sem duplicar.
- `supabase` e `supabase-postgres-best-practices`: consultar apenas se alterações afetarem Auth, RLS, banco, Storage ou Edge Functions.

Não reinstale skills. Não instale `composition-patterns`, que não está disponível. Não instale ferramentas redundantes. No relatório, cite os caminhos exatos dos `SKILL.md` consultados e o que foi aplicado.

## 3. Diagnóstico PWA já existente — não reconstruir sem necessidade

O repositório já contém:
- `vite-plugin-pwa` com `registerType: 'prompt'`;
- manifest com nome, `display: standalone`, cores e ícones 192, 512 e maskable;
- metatags Apple e `viewport-fit=cover`;
- `PwaUpdatePrompt` para aceitar ou adiar atualização;
- Service Worker configurado para precache do app shell e sem `runtimeCaching`;
- aviso de offline na interface;
- cache de fotos/API intencionalmente ausente.

Audite o comportamento real do build e do navegador. Preserve a política online-first: nenhum cache de respostas Supabase, dados pessoais, sessão ou fotos; sem Background Sync e sem fila de gravações offline. Não reescreva algo que já funciona.

## 4. Escopo autorizado — preparação técnica local

### 4.1 Instalação e ciclo de vida PWA
- Verifique manifest gerado no build, caminhos, MIME, tamanhos e finalidade dos ícones; confirme que o maskable tem área segura e que os ícones abrem corretamente.
- Verifique critérios de instalabilidade suportados pelos navegadores-alvo e corrija metadados, manifest ou registro do Service Worker se necessário.
- Verifique instalação/abertura standalone nos navegadores em que o ambiente permitir.
- Mantenha o aviso de nova versão com escolha explícita do usuário; teste atualização, adiamento e ativação sem deixar a aplicação em estado inconsistente.
- Se implementar instruções/controle de instalação, respeite as diferenças entre Chromium/Android e Safari/iOS; não prometa um botão nativo onde o navegador não oferece API.
- Não incluir biblioteca só para detectar instalação se eventos nativos e instruções simples forem suficientes.

### 4.2 Cache, offline e conectividade
- Prove por inspeção e testes que somente o shell estático pode ser precacheado.
- Supabase Auth, PostgREST, RPC, Storage, imagens privadas e URLs assinadas não podem entrar em cache.
- Sem conexão, apresentar estado claro e bloquear gravações; ao retornar a conexão, permitir nova tentativa consciente do usuário.
- Não enfileirar ou enviar alterações silenciosamente após reconexão.
- Testar primeiro carregamento online, app já carregado offline, refresh offline, reconexão e atualização do Service Worker.
- Não afirmar que a instalação offline funciona se o shell não tiver sido carregado antes.

### 4.3 Qualidade da interface e dispositivos
- Verifique layout e usabilidade em larguras 360, 375, 390, 768 e desktop; use emulação automatizada quando disponível.
- Conferir safe areas, teclado virtual, rolagem, foco, contraste, alvos de toque, mensagens, estados loading/erro/vazio/conflito e navegação.
- Conferir câmera/galeria, permissões e cancelamento do seletor de arquivos; fotos continuam sem upload offline.
- Testar teclado e leitor de tela nos fluxos críticos quando a ferramenta permitir.
- Não declarar teste em aparelho físico sem executar em aparelho físico.
- A pendência P-13 (modelos e sistemas dos celulares reais da equipe) deve permanecer aberta até haver dados e teste real. Prepare uma matriz objetiva para Android/Chrome e iPhone/Safari, mas não invente modelos nem declare compatibilidade física sem evidência.

### 4.4 Testes automatizados e qualidade
- Reconcilie `docs/11-qualidade-e-testes.md` com o projeto: no `package.json` e `package-lock.json` atualmente não constam Playwright, Vitest nem Testing Library, e não há diretório `e2e/` no repositório. Não relate essas ferramentas como já instaladas.
- Avalie cobertura existente: pgTAP, scripts Storage/concorrência, Edge Function, typecheck, oxlint e build.
- Proponha e implemente a menor camada útil de testes frontend/E2E para fluxos críticos, usando versões compatíveis com React 19/Vite 8/Node exigido. Instale dependências somente se houver benefício verificável e justifique brevemente.
- Priorize testes reproduzíveis locais para login/troca de senha, controle por papel/setor, rotas, criação/execução/conclusão/reabertura de OS, falhas de rede e PWA update/offline.
- Não duplicar com testes pgTAP existentes nem criar suíte frágil que dependa de dados reais.
- Rodar `npm ci`, typecheck, oxlint, build, pgTAP, Storage e concorrência relevantes; executar os E2E adicionados.
- Auditar avisos de bundle (>500 kB) e os quatro alertas moderados npm ligados a `minimatch/glob` via `workbox-build`. Corrigir apenas com solução compatível comprovada; não usar `npm audit fix --force`, não fazer downgrade quebrador nem atualizar versões arbitrariamente. Se não houver correção segura, documentar risco e impacto.
- Revisar configuração PWA, cache e exposição de segredos; executar auditoria Supabase/RLS/Storage apenas quando ambiente local e ferramentas suportarem. Não alegar auditoria externa se não foi executada.
- Se CI do GitHub Actions for proposta, manter workflow sem segredos, sem deploy e sem serviços pagos; só adicionar se realmente melhora repetibilidade e não gera acoplamento desnecessário.

### 4.5 Segurança e privacidade pré-piloto
- Revisar RLS/GRANTs, Auth, Edge Function `admin-users`, Storage privado, URLs assinadas, logs e build frontend.
- Confirmar que nenhuma chave secreta/service_role, dados reais, nomes/e-mails reais, senhas temporárias ou fotos operacionais estão no repositório ou nos artefatos públicos.
- Não alterar políticas de negócio aprovadas sem justificar e testar.
- O repositório é público por decisão atual do usuário; antes do piloto deve haver uma decisão explícita de manter público ou torná-lo privado. Não altere sua visibilidade nesta etapa. **Atualização (18/12/2026):** decisão tomada — repositório permanece público por decisão do proprietário; continua proibido versionar segredos, credenciais, dados reais ou senhas temporárias.
- Rever CORS em código/configuração e deixar a validação no host real como pendência até existir ambiente hospedado.

## 5. Gates que NÃO estão autorizados nesta tarefa

### Gate P-13 — teste com aparelhos reais
Preparar matriz e instruções, mas não afirmar aprovação em Android/iOS físicos sem testar os aparelhos da equipe. Modelos/versões dos oito aparelhos ainda não foram informados. Solicitar esses dados somente quando forem necessários para marcar a validação física.

### Gate P-14 — infraestrutura
Hospedagem, domínio, SMTP e eventual projeto Supabase remoto continuam sem decisão. Não criar contas, projetos, bancos remotos, buckets, domínios, DNS, SMTP, secrets nem serviços pagos. Preparar comparação de opções e custos apenas quando solicitado/necessário, sem contratar ou configurar.

### Piloto com os oito usuários
Não criar contas reais nem convidar funcionários. Não importar dados reais, não enviar fotos operacionais e não colocar o sistema em uso. Um piloto requer autorização específica, definição de ambiente hospedado, dispositivos, responsáveis, suporte, backup/restore e plano de reversão.

### Produção e deploy
Expressamente fora da autorização atual. Não publicar preview, hosting, domínio ou deploy automático. Nenhuma credencial remota.

## 6. Critérios de conclusão desta execução local

A parte técnica local da Etapa 6 só poderá ser entregue como pronta para revisão se:
1. comportamento do manifest, ícones, Service Worker e atualização estiver validado no build;
2. cache limitado ao app shell e sem cache de dados privados/fotos estiver comprovado;
3. estados offline/reconexão não perderem nem enviarem alterações silenciosamente;
4. layouts e fluxos críticos forem verificados nas larguras suportadas;
5. testes automatizados existentes e novos passarem;
6. typecheck, oxlint, build e testes locais relevantes passarem;
7. revisão de segurança/privacidade não identificar segredo ou vazamento crítico;
8. limitações de aparelhos físicos, hospedagem e piloto estiverem explícitas, sem fingir conclusão desses gates.

Se testes físicos ou infraestrutura impedirem o aceite total da Etapa 6, registre como “preparação técnica local concluída; gates P-13/P-14/piloto pendentes”, não como etapa integralmente concluída.

## 7. Economia de tokens
- Uma sessão nova exclusiva da Etapa 6.
- Ler somente documentos/arquivos listados e dependências necessárias.
- Não resumir o projeto inteiro nem pedir ao usuário para colar conteúdo já versionado.
- Fazer buscas pontuais e evitar leitura repetida de arquivos grandes.
- Consultar cada skill pertinente uma vez.
- Agrupar testes e não repetir testes sem alteração relevante.
- Não sacrificar segurança ou qualidade para economizar tokens.
- Relatório final curto, com resultados, arquivos, testes, skills, riscos e próximo gate.

## 8. Documentação, commit e parada
- Atualizar `docs/16-estado-atual.md` com resumo curto (até ~15 linhas para o handoff), `docs/10-roadmap.md`, `docs/11-qualidade-e-testes.md` e `README.md` somente onde o estado realmente mudar.
- Atualizar `CLAUDE.md` com o estado e a proibição explícita de piloto/deploy sem nova autorização.
- Registrar o resultado de P-13/P-14 sem inventar definições.
- Fazer commit local na `main` conforme instrução do usuário; não fazer push nesta tarefa.
- Não incluir `.claude/`, `skills-lock.json` ou arquivos de ambiente.
- Parar e aguardar revisão. Não iniciar piloto, produção, hosting, deploy ou qualquer etapa posterior.

Relatório final: resultado da preparação local; arquivos alterados; testes e resultados; skills realmente consultadas; riscos/pendências; SHA completo; confirmação de que nenhum piloto, projeto remoto, hosting ou deploy foi iniciado.
