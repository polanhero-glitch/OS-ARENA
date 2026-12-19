# Etapa 7 — Homologação e preparação do pré-piloto

**Repositório:** `polanhero-glitch/OS-ARENA`
**Branch:** `main`
**Base:** Etapa 6 aprovada; commit final `d28f910df398b41949c72f68e67442e4459a464b`.
**Estado deste documento:** **especificação aprovada em 18/12/2026; Fase A documental concluída; G1 autorizado para infraestrutura gratuita de homologação.**

> Esta especificação foi aprovada pelo proprietário em 18/12/2026. A Fase A documental foi concluída e G1 foi autorizado para a stack gratuita de homologação (Cloudflare Pages Free + Supabase Free). Isso autoriza somente a configuração do ambiente de homologação e os ajustes expressamente aprovados. **G2, G3 e G4 continuam gates separados e não estão autorizados/aprovados.** Nenhuma parte deste documento autoriza criar contas reais, iniciar o piloto ou implantar produção. O estado operacional e as evidências atuais estão em `docs/19-homologacao.md`; a matriz física está em `docs/20-matriz-aparelhos.md`.

---

## Estado operacional registrado em 18/12/2026

- Especificação aprovada; Fase A documental concluída.
- G1 autorizado com plano gratuito: Cloudflare Pages Free e Supabase Free em `sa-east-1`; URL temporária `https://os-arena-homologacao.pages.dev`.
- Projeto remoto Supabase exclusivo de homologação criado; Auth signup desligado; Site URL e Redirect URL limitadas ao endereço HTTPS do Pages; variável `ADMIN_USERS_ALLOWED_ORIGINS` definida com a origem exata do Pages.
- PT-01, PT-02 e PT-03 concluídos; PT-04, PT-05 e PT-07 parciais; PT-06 e PT-08 não executados. Portanto, G2 não está liberado.
- G3 não aprovado; G4 não autorizado. Nenhum dado real foi criado/importado e nenhum aparelho foi testado.
- Consultar `docs/19-homologacao.md` para a configuração e as pendências, `docs/20-matriz-aparelhos.md` para a matriz e `docs/14-registro-de-decisoes.md` para as decisões formais.

## 1. Objetivo e escopo

**Objetivo:** preparar as condições técnicas e operacionais para validar o OS ARENA em aparelhos reais, em um ambiente de **homologação** separado, e reunir evidências suficientes para que o proprietário decida, de forma informada, se autoriza um piloto.

**Escopo (quatro blocos):**
1. **P-14 — Infraestrutura:** requisitos, critérios de escolha e decisões do proprietário para hospedagem, Supabase de homologação, domínio/HTTPS, SMTP, CORS, segredos, backup, monitoramento e custos (seção 3).
2. **P-13 — Aparelhos reais:** matriz de testes Android/Chrome e iPhone/Safari e suas dependências (seção 4).
3. **Preparação do piloto:** critérios de entrada do piloto com 2 gestores e 6 funcionários (seção 5).
4. **Separação de ambientes:** homologação ≠ piloto ≠ produção (seção 6).

## 2. O que será executado (após aprovação) e o que fica fora

### 2.1 Executado na Etapa 7
| Fase | Atividade | Autorização necessária |
|---|---|---|
| A — Documental/local | Registrar decisões de P-14 tomadas pelo proprietário; preparar runbooks (configuração de homologação, backup/restauração, suporte, reversão); preparar o arquivo da matriz de aparelhos; ajustes locais de configuração que não exijam serviço externo (ex.: cabeçalhos de cache documentados, variáveis de exemplo). | Aprovação desta Etapa 7. |
| B — Ambiente de homologação | Criar projeto Supabase de homologação, hospedagem do frontend, domínio/HTTPS e, se decidido, SMTP; aplicar migrations; configurar segredos e CORS; criar contas **fictícias** de teste. | **G1**: autorização expressa do proprietário, com fornecedor, plano e custo aceitos (seção 3.11). |
| C — Testes em aparelhos | Executar a matriz da seção 4 nos aparelhos disponíveis, com contas e dados fictícios. | **G2**: ambiente de homologação aprovado + aparelhos disponibilizados pelo proprietário. |
| D — Backup/restauração | Executar e evidenciar backup e restauração do ambiente de homologação. | Incluído em G1; restauração só em ambiente descartável. |
| E — Dossiê de decisão | Consolidar evidências e a lista de critérios da seção 5 para o proprietário decidir sobre o piloto. | Nenhuma além da etapa; **não inicia o piloto**. |

### 2.2 Fora do escopo da Etapa 7
- Iniciar o piloto, criar contas reais de funcionários ou importar dados reais (gate **G4**, autorização própria).
- Produção, ambiente de produção e deploy de produção (autorização própria, fora desta etapa).
- Novas funcionalidades de produto; checklist/registro de segurança (excluído pela D-017); offline com sincronização, push, Realtime, estoque.
- Contratar serviço pago ou assumir custo sem a decisão registrada em G1.
- Reinstalar skills ou adicionar dependências sem relação direta com a etapa.
- Testar em aparelhos que não foram disponibilizados ou marcar testes como concluídos sem execução.

## 3. Bloco 1 — Planejamento da infraestrutura (P-14)

Regras gerais: nenhum fornecedor é escolhido nesta especificação. A escolha deve citar a documentação oficial consultada (com data), os critérios atendidos e o custo vigente **lido na página oficial no dia da decisão**. Não estimar nem inventar preços. A stack (Supabase) já é decisão tomada; o **plano** do Supabase não é.

### 3.1 Hospedagem do frontend PWA
**Requisitos:** servir arquivos estáticos do build Vite com HTTPS; fallback de SPA para `index.html` (rotas do React Router; o SW já usa `navigateFallback: '/index.html'`); cabeçalhos configuráveis — `sw.js`, `index.html` e `manifest.webmanifest` sem cache longo, assets com hash podem ser imutáveis; MIME correto do manifest; domínio próprio; variáveis `VITE_*` injetadas no build; possibilidade de voltar a uma versão anterior (reversão).
**Critérios de escolha:** atendimento aos requisitos; facilidade de reversão; logs de acesso; região/latência para usuários no Brasil; termos e limites do plano; custo recorrente; facilidade de migrar para outro fornecedor.
**Decisão do proprietário:** fornecedor, plano, conta titular (de quem é a conta) e quem terá acesso.

### 3.2 Projeto Supabase de homologação
**Requisitos:** projeto **exclusivo de homologação**, nunca reutilizado como produção; região definida (avaliar proximidade do Brasil); migrations aplicadas a partir do repositório na ordem versionada, sem edição de migrations antigas; `seed.sql` fictício apenas se decidido; Auth com `enable_signup=false` (como no `supabase/config.jsonc` local), senha mínima de 10 caracteres, Site URL e redirect URLs restritos ao domínio de homologação; Edge Function `admin-users` publicada com segredos próprios; bucket privado `os-fotos` com as mesmas policies e limites (5 MB, JPEG/PNG/WebP, 10 por OS); advisors de segurança sem achados críticos.
**Pendência técnica a definir na execução:** procedimento seguro para o **primeiro gestor** no ambiente remoto. O script atual (`scripts/bootstrap-first-manager.mjs`) é local; não criar endpoint público de bootstrap. Documentar o procedimento antes de G1 ser executado.
**Decisão do proprietário:** plano do Supabase, região, titular da organização e quem terá acesso ao painel.

### 3.3 Banco e Storage separados
- Homologação nunca compartilha banco, Storage, chaves ou contas com piloto/produção.
- Nenhum dado real (nomes de funcionários, setores reais, fotos operacionais) entra em homologação.
- Fotos de teste: imagens genéricas sem pessoas, locais ou documentos reais.
- Se houver ambiente de piloto/produção no futuro, será **outro projeto**, com autorização própria.

### 3.4 Domínio próprio e HTTPS
**Requisitos:** HTTPS válido e renovado automaticamente (PWA, Service Worker e câmera exigem contexto seguro); subdomínio de homologação claramente identificado (ex.: um rótulo como `homolog.` — nome final a decidir), distinto do futuro endereço de produção; DNS sob controle do proprietário.
**Decisão do proprietário:** usar domínio próprio já existente, registrar um novo ou usar temporariamente o endereço fornecido pela hospedagem; titular do registro de domínio.

### 3.5 SMTP e e-mails de autenticação
- A V1 não depende de SMTP: contas são criadas com senha temporária e troca obrigatória (docs/07, docs/13).
- Avaliar se a homologação precisa de recuperação de senha por e-mail. Se não precisar, manter e-mails desativados/irrelevantes e documentar o procedimento de nova senha temporária pelo gestor.
- Se precisar, verificar na documentação oficial do Supabase os limites atuais do envio padrão e a necessidade de SMTP próprio; configurar SPF/DKIM do domínio.
**Decisão do proprietário:** homologação com ou sem e-mail; se com e-mail, qual provedor SMTP e remetente.

### 3.6 CORS da Edge Function `admin-users`
- A função lê `ADMIN_USERS_ALLOWED_ORIGINS` (padrão: `http://localhost:5173,http://127.0.0.1:5173`).
- Em homologação: definir **somente** a origem HTTPS exata do frontend de homologação; sem curinga `*`, sem localhost.
- Critério verificável: requisição de origem não listada é rejeitada; origem de homologação funciona (evidência por teste registrado).

### 3.7 Variáveis de ambiente e segredos
| Variável | Onde | Natureza |
|---|---|---|
| `VITE_SUPABASE_URL` | Build do frontend | Pública por design |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Build do frontend | Pública por design (protegida por RLS) |
| `VITE_DEMO_MODE` | Build do frontend | Deve ser `false` |
| `SUPABASE_URL` | Edge Function | Configuração |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Somente Edge Function / scripts administrativos | **Segredo** — nunca no frontend nem no Git |
| `ADMIN_USERS_ALLOWED_ORIGINS` | Edge Function | Configuração restrita (3.6) |

Regras: segredos apenas no gerenciador de segredos do fornecedor e no cofre de senhas do proprietário; verificar na doc oficial quais variáveis o Supabase injeta automaticamente nas Edge Functions; repositório público ⇒ revisar `git diff` e rodar varredura de segredos antes de cada commit; lista de quem tem acesso; procedimento de rotação documentado (incluindo o que fazer se uma chave vazar). Senhas temporárias de teste nunca são registradas no Git.

### 3.8 Backup e restauração
- Verificar na documentação oficial o que o plano escolhido oferece (frequência, retenção, restauração pontual) e **se cobre objetos do Storage** — presumir que não até confirmação.
- Procedimento mínimo independente do plano: dump lógico do banco (esquema + dados) e cópia dos objetos do bucket `os-fotos`, armazenados fora do repositório, sem dados reais.
- Restauração testada em ambiente descartável (ex.: Supabase local), com verificação: contagem de OS/eventos/fotos, login de conta de teste, abertura de foto.
**Decisão do proprietário:** onde guardar os backups, retenção e quem executa.

### 3.9 Monitoramento, logs e suporte
- Fontes: logs do Supabase (API, Auth, Edge Function, Storage) e logs da hospedagem.
- Logs sem senhas, tokens ou dados pessoais; a função `admin-users` não registra segredos (docs/07).
- Opcional, sujeito a decisão: verificação de disponibilidade do endereço de homologação.
- Suporte: canal único de contato durante os testes, responsável técnico e prazo de resposta combinado.
**Decisão do proprietário:** canal de suporte, responsável e se haverá monitoramento externo.

### 3.10 Custos recorrentes e dependência de fornecedores
Para cada fornecedor candidato registrar: plano, custo recorrente lido na página oficial (com data), limites que podem gerar cobrança extra, forma de pagamento/titular, alertas de uso disponíveis, como exportar dados e como sair (plano de saída). O Supabase é dependência estrutural (Auth, RLS, Storage, Edge Functions); hospedagem estática e DNS devem permanecer substituíveis.

### 3.11 Decisões do proprietário antes de qualquer contratação ou configuração (gate G1)
1. Fornecedor e plano da hospedagem do frontend.
2. Plano, região e titular do projeto Supabase de homologação.
3. Domínio: existente, novo ou endereço temporário; nome do subdomínio de homologação.
4. Homologação com ou sem e-mail/SMTP.
5. Orçamento máximo mensal aceito e titular dos pagamentos.
6. Quem terá acesso administrativo a cada serviço.
7. Local e retenção dos backups.
8. Canal de suporte e responsável técnico.
9. Procedimento do primeiro gestor no ambiente remoto (3.2).
10. Autorização expressa para criar os recursos (registrada em `docs/14`).

## 4. Bloco 2 — Validação em aparelhos reais (P-13)

### 4.1 Dependências técnicas
- **Endereço HTTPS acessível pelos aparelhos.** Service Worker, instalação e câmera exigem contexto seguro. `http://` por IP da rede local não registra o SW. No Android é possível testar parcialmente via encaminhamento de porta USB para `localhost`; no iPhone isso não é uma alternativa prática ⇒ os testes iOS dependem do ambiente de homologação (G1) ou de outra solução HTTPS aprovada pelo proprietário (um túnel público expõe a máquina local e também exige autorização).
- **Aparelhos disponibilizados pelo proprietário** (P-13). Identificar no repositório apenas por código genérico (Aparelho A, B…), modelo e versão do sistema — nunca pelo nome do dono.
- Contas **fictícias** de gestor e funcionário criadas em homologação; senhas temporárias fora do Git.
- Imagens de teste genéricas para câmera/galeria.
- Para cenário de atualização: capacidade de publicar uma segunda versão em homologação (pequena mudança visível, ex.: número de versão).
- Evidências: capturas de tela sem dados pessoais; armazenadas fora do repositório ou anonimizadas.

### 4.2 Cabeçalho por aparelho
Preencher um bloco por aparelho testado:

| Campo | Valor |
|---|---|
| Código do aparelho | _(ex.: Aparelho A)_ |
| Modelo | _a preencher — não presumir_ |
| Sistema e versão | _a preencher_ |
| Navegador e versão | _a preencher_ |
| Endereço testado | _URL de homologação_ |
| Data / testador | _a preencher_ |

### 4.3 Matriz Android / Chrome
Resultado inicial de todos os casos: **Não executado**.

| ID | Caso | Resultado esperado | Resultado | Evidência | Problemas | Aprovação |
|---|---|---|---|---|---|---|
| AND-01 | Instalação da PWA | Opção de instalar disponível; ícone e nome corretos na tela inicial | Não executado | | | |
| AND-02 | Abertura standalone | Abre sem barra do navegador, com cor/tema e splash coerentes | Não executado | | | |
| AND-03 | Login | Login com conta fictícia; erro claro para senha inválida | Não executado | | | |
| AND-04 | Troca obrigatória de senha | Primeiro acesso exige troca; app bloqueado até concluir | Não executado | | | |
| AND-05 | Navegação | Menus, voltar do sistema e rotas diretas funcionam no modo instalado | Não executado | | | |
| AND-06 | Execução de OS | Funcionário inicia, pausa, retoma, registra material e conclui OS do próprio setor; não vê outro setor | Não executado | | | |
| AND-07 | Câmera | Foto tirada pela câmera é enviada e exibida | Não executado | | | |
| AND-08 | Galeria | Foto da galeria é enviada; arquivo acima de 5 MB ou tipo inválido é recusado com mensagem | Não executado | | | |
| AND-09 | Teclado virtual | Campos não ficam escondidos; botões de ação acessíveis com teclado aberto | Não executado | | | |
| AND-10 | Safe areas | Conteúdo não fica sob barra de status/navegação ou recortes da tela | Não executado | | | |
| AND-11 | Mudança de conexão | Wi-Fi ↔ dados móveis sem perder sessão; erro de API oferece "Tentar de novo" | Não executado | | | |
| AND-12 | Offline | Faixa de offline; gravações bloqueadas com mensagem clara; app volta ao normal ao reconectar | Não executado | | | |
| AND-13 | Atualização do SW | Após nova versão publicada, aviso "Atualizar agora/Depois" aparece; atualizar carrega a nova versão sem tela de erro | Não executado | | | |

### 4.4 Matriz iPhone / Safari
Resultado inicial de todos os casos: **Não executado**.

| ID | Caso | Resultado esperado | Resultado | Evidência | Problemas | Aprovação |
|---|---|---|---|---|---|---|
| IOS-01 | Adicionar à Tela de Início | Pelo menu Compartilhar; ícone e nome corretos | Não executado | | | |
| IOS-02 | Abertura standalone | Abre sem interface do Safari; barra de status legível | Não executado | | | |
| IOS-03 | Login | Login com conta fictícia; sessão preservada ao reabrir o app instalado | Não executado | | | |
| IOS-04 | Troca obrigatória de senha | Primeiro acesso exige troca; app bloqueado até concluir | Não executado | | | |
| IOS-05 | Navegação | Rotas e gesto de voltar funcionam no modo instalado | Não executado | | | |
| IOS-06 | Execução de OS | Mesmo fluxo de AND-06 | Não executado | | | |
| IOS-07 | Câmera | Foto pela câmera enviada e exibida (incluindo formato padrão do iPhone convertido/aceito ou recusado com mensagem clara) | Não executado | | | |
| IOS-08 | Galeria | Foto da galeria enviada; limites de 5 MB/tipo respeitados com mensagem | Não executado | | | |
| IOS-09 | Teclado virtual | Campos visíveis; sem zoom automático indesejado ao focar | Não executado | | | |
| IOS-10 | Safe areas | Conteúdo respeita notch/Dynamic Island e indicador inferior | Não executado | | | |
| IOS-11 | Mudança de conexão | Wi-Fi ↔ dados móveis e modo avião: faixa offline, gravações bloqueadas, recuperação ao reconectar | Não executado | | | |
| IOS-12 | Atualização e comportamento do SW | Nova versão detectada ao reabrir; aviso de atualização funciona; app não fica preso em versão antiga | Não executado | | | |

### 4.5 Critério de aprovação da matriz
- Cada caso: **Aprovado**, **Aprovado com ressalva** (problema registrado e aceito pelo proprietário) ou **Reprovado**.
- P-13 só é considerada atendida quando houver pelo menos um aparelho Android e um iPhone representativos dos usados pela equipe (lista fornecida pelo proprietário), todos os casos executados e nenhum caso reprovado sem correção ou aceite expresso.

## 5. Bloco 3 — Preparação para o piloto (gate G4)

O piloto é um **gate próprio** e depende de autorização expressa. Critérios que devem estar cumpridos e evidenciados antes de pedir essa autorização:

| # | Critério | Evidência esperada |
|---|---|---|
| PP-01 | Homologação aprovada pelo proprietário | Registro em `docs/14` |
| PP-02 | Matriz de aparelhos aprovada (4.5) | Arquivo da matriz preenchido |
| PP-03 | Contas e permissões conferidas: 2 gestores, 6 funcionários, cada funcionário em um único setor, isolamento por setor testado | Checklist de conferência sem dados pessoais no Git |
| PP-04 | Substituição de dados fictícios por reais somente com autorização e procedimento escrito (quem fornece, como entra, onde fica, como corrigir) | Procedimento aprovado; dados reais fora do Git |
| PP-05 | Backup e restauração verificados no ambiente que receberá o piloto | Registro do teste de restauração |
| PP-06 | Procedimento de suporte e comunicação: canal, horários, responsável, como reportar problema | Documento de suporte |
| PP-07 | Plano de reversão: como voltar para a versão anterior do frontend e do banco, e como a equipe volta ao processo atual sem o app | Runbook de reversão |
| PP-08 | Critérios de interrupção definidos (ex.: vazamento de dados entre setores, perda de OS ou fotos, impossibilidade de login generalizada, falha de segurança) | Lista aprovada |
| PP-09 | Responsáveis pelo acompanhamento nomeados pelo proprietário (fora do Git se forem dados pessoais) | Confirmação do proprietário |
| PP-10 | CORS restrito, segredos fora do Git, advisors sem achados críticos, `npm audit` revisado | Relatório de verificação |
| PP-11 | Duração, objetivos e forma de coleta de feedback do piloto definidos | Plano do piloto |

## 6. Bloco 4 — Separação entre homologação, piloto e produção
- **Homologação não é produção.** É um ambiente de teste, com dados fictícios, que pode ser apagado.
- **Não reutilizar dados reais na homologação** — nem nomes, nem setores reais, nem fotos operacionais.
- **Não importar dados de funcionários sem autorização** expressa e procedimento definido (PP-04).
- **Não iniciar o piloto automaticamente** após a homologação: o piloto exige o gate G4.
- **Produção e deploy de produção possuem autorização própria**, distinta da Etapa 7 e do piloto.
- O ambiente usado no piloto (reaproveitar o de homologação ou criar outro) é decisão do proprietário no gate G4; se reaproveitado, deve ser limpo de contas e dados de teste antes.

## 7. Ordem de execução e gates
1. **Aprovação desta especificação** pelo proprietário → libera a Fase A.
2. Fase A: preparar runbooks, arquivo da matriz e lista de decisões de P-14.
3. **G1 — Infraestrutura de homologação:** proprietário toma as decisões da seção 3.11 e autoriza criar recursos.
4. Fase B: configurar homologação (Supabase, hospedagem, domínio/HTTPS, segredos, CORS, contas fictícias); Fase D: backup/restauração.
5. **G2 — Homologação técnica aprovada** + aparelhos disponibilizados.
6. Fase C: executar a matriz de aparelhos; corrigir problemas (correções de código seguem o processo normal com commit e revisão).
7. **G3 — Homologação aprovada:** proprietário revisa matriz, backups e verificações.
8. Fase E: dossiê de prontidão do piloto (seção 5). **Parada obrigatória.**
9. **G4 — Piloto:** somente com autorização expressa e separada. Fora da Etapa 7.

## 8. Arquivos e evidências a produzir
| Arquivo | Conteúdo |
|---|---|
| `docs/19-homologacao.md` | Decisões de P-14 registradas, configuração do ambiente (sem segredos), variáveis por ambiente, procedimento do primeiro gestor, backup/restauração, monitoramento, suporte e reversão |
| `docs/20-matriz-aparelhos.md` | Matriz da seção 4 preenchida por aparelho, sem nomes de pessoas |
| `docs/16-estado-atual.md` | Estado curto e próximo passo |
| `docs/14-registro-de-decisoes.md` | Gates G1–G3 e decisões de P-14 com data |
| `docs/13-decisoes-e-pendencias.md` | P-13 e P-14 atualizadas |

Evidências: capturas de tela anonimizadas, saídas de testes de CORS/advisors/varredura de segredos, registro do teste de restauração. Nada disso pode conter segredos, senhas temporárias ou dados pessoais reais.

## 9. Critérios verificáveis de aprovação da Etapa 7
1. Todas as decisões da seção 3.11 registradas com data, fornecedor, plano e custo lido na fonte oficial.
2. Ambiente de homologação acessível por HTTPS, separado de qualquer produção, com migrations aplicadas e `enable_signup=false`.
3. CORS de `admin-users` restrito à origem de homologação, com teste de origem negada.
4. Nenhum segredo no frontend ou no Git (varredura registrada); `VITE_DEMO_MODE=false` no build de homologação.
5. Backup e restauração executados e verificados em ambiente descartável.
6. Matriz Android e iOS executada nos aparelhos disponibilizados, conforme 4.5.
7. Regressão: typecheck, lint, build, pgTAP e E2E aprovados após qualquer correção de código.
8. Dossiê da seção 5 entregue; nenhum dado real usado.

## 10. Riscos e mitigações
| Risco | Mitigação |
|---|---|
| Vazamento de segredo em repositório público | Segredos só em gerenciadores; revisão de diff e varredura antes de commit; rotação documentada |
| Homologação confundida com produção | Subdomínio e nome de projeto explícitos; dados só fictícios; seção 6 |
| Dados reais entrando cedo | Gate G4 e procedimento PP-04 |
| CORS aberto ou incorreto | Origem exata, sem curinga; teste de origem negada |
| Comportamento de PWA no iOS diferente do Android | Matriz iOS própria; testes de atualização e câmera dedicados |
| Aparelhos da equipe indisponíveis ou diferentes dos testados | Lista P-13 fornecida pelo proprietário; aprovação com ressalva explícita |
| Custos inesperados | Orçamento máximo em G1; alertas de uso; plano lido na fonte oficial |
| Backup sem cobertura do Storage | Cópia separada dos objetos; teste de restauração |
| Primeiro gestor remoto criado de forma insegura | Procedimento documentado antes de G1; sem endpoint público |
| Dependência de fornecedor | Plano de saída registrado; hospedagem estática substituível |
| Alertas `npm audit` (build) | Reavaliar antes do piloto; não usar `--force` sem análise |

## 11. Condições para avançar ao piloto
Todos os critérios PP-01 a PP-11 cumpridos e evidenciados; G1–G3 aprovados; autorização expressa do proprietário para o piloto (G4), registrada em `docs/14`.

## 12. Condições que impedem o avanço
- Qualquer caso da matriz reprovado sem correção ou sem aceite expresso.
- Isolamento por setor ou permissões falhando em qualquer ambiente.
- Segredo exposto sem rotação concluída.
- Backup/restauração não verificado.
- CORS não restrito ou advisors com achados críticos abertos.
- Dados reais presentes em homologação ou no Git.
- Ausência de plano de reversão, suporte ou critérios de interrupção.
- Decisões de P-14 ainda abertas ou custos não aceitos.
- Falta de autorização expressa do proprietário.

## 13. Instruções para a sessão de execução (quando autorizada)
Sessão nova, dedicada à Etapa 7. Confirmar repositório e sincronizar com `origin/main` sem comandos destrutivos; ler `CLAUDE.md`, `docs/16-estado-atual.md`, este arquivo e `docs/15-economia-de-tokens.md`; consultar apenas os trechos necessários de `docs/07`, `docs/08`, `docs/09`, `docs/11` e `docs/18`. Consultar os `SKILL.md` reais de `supabase` (configuração remota, Auth, Edge Functions, Storage) apenas quando a fase exigir. Executar somente a fase autorizada, registrar evidências, atualizar o estado e parar no gate seguinte.