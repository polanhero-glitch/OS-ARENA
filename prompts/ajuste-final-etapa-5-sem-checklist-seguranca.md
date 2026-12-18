# Ajuste final da Etapa 5 — remover checklist/registro de segurança da V1

**Repositório:** `polanhero-glitch/OS-ARENA`  
**Branch:** `main`  
**Autorização:** decisão expressa do usuário em 18/12/2026: “não precisa desse checklist”.  
**Decisão registrada:** D-017 em `docs/14-registro-de-decisoes.md`; P-09 resolvida como não aplicável em `docs/13-decisoes-e-pendencias.md`.  
**Estado:** tarefa final e única de implementação da Etapa 5; decisão D-017 autorizada pelo usuário. Etapa 5 aguarda somente esta correção técnica e a revisão final.  
**Uso:** este arquivo é a especificação completa para uma única sessão nova do Claude Code. Não será necessário enviar outro prompt para continuar ou completar esta tarefa.  
**Limites:** somente este ajuste de encerramento da Etapa 5; commit local na `main`; sem push, deploy, produção, piloto ou Etapa 6.

## 1. Decisão de produto — não reinterpretar

O usuário decidiu que o OS ARENA V1 **não terá checklist, formulário nem registro de segurança operacional**.

Consequências obrigatórias:
- Não perguntar nem registrar EPI, riscos, precauções, isolamento/sinalização ou LOTO no aplicativo.
- Não exibir o campo/checkbox “Exige registro de segurança”.
- Não bloquear início, conclusão ou reabertura de OS por causa de P-09 ou `requires_safety`.
- Não manter a P-09 como bloqueio de aceite; ela foi resolvida como não aplicável à V1.
- Procedimentos oficiais de segurança do trabalho continuam sob responsabilidade da empresa e fora do OS ARENA. A remoção do recurso no app não dispensa procedimentos, treinamentos, permissões de trabalho, EPI, bloqueio físico ou normas aplicáveis.
- Não substituir o checklist por outro formulário, texto livre ou controle de segurança improvisado.

## 2. Preparação econômica

1. Inicie em sessão nova.
2. Confirme repositório, `origin`, branch, `git status` e commits locais/remotos. Faça fetch e sincronize com `origin/main` sem descartar alterações locais; não use `reset --hard` nem force push.
3. Leia `CLAUDE.md`, `docs/16-estado-atual.md`, `docs/15-economia-de-tokens.md`, este arquivo e a seção D-017/P-09 de `docs/13-decisoes-e-pendencias.md`.
4. Consulte somente os trechos relevantes de `docs/02-escopo-v1.md`, `docs/03-requisitos-funcionais.md`, `docs/06-dados-e-modelo-conceitual.md`, `docs/14-registro-de-decisoes.md` e das migrations Etapas 4/5.
5. Faça buscas pontuais por `requires_safety`, `safety_checklist_pending`, `safety_requirement_locked`, `safety_answer`, “Exige registro de segurança”, “checklist de segurança” e mensagens associadas. Não leia o repositório inteiro.
6. Consulte os `SKILL.md` reais já instalados que forem pertinentes: `supabase` e `supabase-postgres-best-practices` para a migration/RPC/RLS; `vercel-react-best-practices` ou `react-best-practices`, `frontend-design` e `web-design-guidelines` para remover os controles visuais e preservar consistência. Não reinstale skills. PWA Development não é necessário salvo se a busca revelar código PWA afetado.
7. Siga `docs/15-economia-de-tokens.md`: leitura seletiva, sem resumo geral, sem repetição de testes não afetados e relatório final curto.

Se o remoto tiver commits que não estão no local ou houver alterações locais inesperadas, preserve tudo e informe antes de modificar.

## 3. Alterações necessárias

### 3.1 Banco e migrations

- Não edite migrations já publicadas/aplicadas. Crie uma migration corretiva nova.
- Retire a trava temporária criada em `20261218142933_p09_lock_requires_safety.sql`: remova o trigger `work_orders_lock_requires_safety` e sua função privada associada.
- Remova todas as condições que lançam `safety_checklist_pending` de funções, triggers, RPCs ou validações de transição/conclusão.
- Remova o mecanismo de dados `requires_safety` da V1, incluindo a coluna de `work_orders` e os parâmetros `p_requires_safety` das RPCs de criação/edição, desde que a migração recrie corretamente as funções dependentes e preserve seus privilégios. O objetivo é não deixar um campo sem significado nem uma API que continue aceitando essa decisão.
- Inspecione dependências e assinaturas de funções antes de dropar/recriar. Não use `CASCADE` às cegas. Preserve `SECURITY DEFINER`, `SET search_path = ''`, schema `private`, referências qualificadas, validações de ator, RLS, GRANTs e controle de versão. Reaplique explicitamente os GRANTs/REVOKEs das funções recriadas.
- Se descobrir dependência que torne a remoção da coluna incompatível com os fluxos atuais, não deixe uma remoção parcial: mantenha-a temporariamente como legado, force-a a `false` no banco e impeça sua exposição/alteração pelo cliente; documente precisamente a limitação. Não deixe nenhum bloqueio de conclusão ativo por esse legado.
- Migrations antigas permanecem intactas; o reset local deve construir o schema final apenas aplicando todas as migrations em ordem.

### 3.2 API, tipos e interface

- Remova `requiresSafety`/ `requires_safety` dos tipos de domínio, formulários, mock data, payloads, mapeamentos e chamadas RPC do frontend.
- Remova o checkbox “Exige registro de segurança”, o aviso P-09, mensagens `safety_checklist_pending` e qualquer botão/desabilitação de conclusão condicionada a esse campo.
- Remova equivalentes no modo demonstração, evitando comportamento divergente.
- Atualize `src/types/database.ts` por geração a partir do schema local final.
- Não redesenhe outras partes; preserve as telas e regras operacionais da Etapa 5.

### 3.3 Testes

- Atualize os testes que dependiam de `requires_safety` ou da trava provisória. Migrations antigas não são editadas; arquivos de teste atuais podem ser corrigidos.
- Remova/substitua `06_safety_lock.test.sql`: não deve continuar testando como requisito o bloqueio provisório.
- Acrescente testes que provem:
  - criação e edição de OS sem campo de checklist;
  - conclusão normal de OS, sem erro `safety_checklist_pending`;
  - inexistência de possibilidade de bloquear conclusão por um campo de segurança legado;
  - transições, RLS, participantes, relatórios, Storage e concorrência continuam intactos.
- Rode `supabase db reset` limpo e a suíte completa `supabase test db`.
- Rode novamente os testes de Storage, concorrência relevante, E2E dos fluxos principais, `typecheck`, `oxlint` e build. Não repetir testes sem relação com a mudança, a menos que a suíte limpa exija.

## 4. Documentação e estado

A documentação já registra D-017:
- `docs/02-escopo-v1.md`
- `docs/03-requisitos-funcionais.md`
- `docs/06-dados-e-modelo-conceitual.md`
- `docs/13-decisoes-e-pendencias.md`
- `docs/14-registro-de-decisoes.md`
- `docs/10-roadmap.md`
- `docs/16-estado-atual.md`
- `CLAUDE.md`
- `prompts/etapa-5-execucao-historicos.md`

Confira e corrija qualquer menção residual contraditória. Atualize `docs/16-estado-atual.md` com a migration corretiva, novos testes e qualquer limitação remanescente. P-09 deve aparecer como resolvida/não aplicável, não como bloqueio aberto.

## 5. Parada e entrega

Esta é a última tarefa de implementação da Etapa 5. Execute tudo o que estiver listado neste documento na mesma sessão, sem interromper para pedir outro prompt, sem dividir em uma nova etapa e sem solicitar que o usuário repita a autorização. Só pare antes de concluir se encontrar uma divergência real que torne a correção insegura ou destrutiva; nesse caso, preserve o trabalho e explique exatamente o bloqueio.

- Faça commit local na `main`, sem push.
- Não faça deploy nem use projeto remoto/produção.
- Não inicie Etapa 6, piloto ou integração da tela demonstrativa de usuários.
- Preserve `.claude/` e `skills-lock.json` fora do Git.
- Pare para revisão e apresente: resumo do que foi removido; migration; arquivos alterados; testes e resultados; skills realmente consultadas; pendências; SHA completo do commit local; confirmação de que não houve push/deploy e de que a Etapa 6 não começou.

A Etapa 5 só poderá ser considerada pronta para aprovação depois que não restar campo, bloqueio, mensagem ou comportamento de checklist de segurança no produto V1 e todos os testes relevantes passarem.
