# Etapa 5 — Execução, participantes, materiais, fotos e históricos

**Repositório:** \`polanhero-glitch/OS-ARENA\`  
**Branch:** \`main\`  
**Estado:** especificação preparada; autorização explícita concedida pelo usuário em **18/12/2026**; implementação ainda não iniciada.  
**Pré-condição:** iniciar após confirmar e sincronizar `origin/main`, ler as instruções obrigatórias e respeitar o gate específico da pendência P-09.  
**Parada obrigatória:** concluir apenas esta etapa, atualizar documentação, fazer commit na \`main\` e parar. Não iniciar Etapa 6, piloto ou deploy.

## 1. Preparação e fonte da verdade

1. Confirme repositório, remoto e branch; faça fetch e sincronize com \`origin/main\`, preservando qualquer trabalho local.
2. Leia \`CLAUDE.md\`, \`docs/16-estado-atual.md\`, este prompt, \`docs/15-economia-de-tokens.md\` e os trechos necessários de:
   - \`docs/02-escopo-v1.md\`
   - \`docs/05-perfis-e-permissoes.md\`
   - \`docs/06-dados-e-modelo-conceitual.md\`
   - \`docs/07-arquitetura-tecnica.md\`
   - \`docs/08-seguranca-e-privacidade.md\`
   - \`docs/11-qualidade-e-testes.md\`
   - \`docs/13-decisoes-e-pendencias.md\`
3. Inspecione o schema, as migrations e os fluxos da Etapa 4 antes de alterar qualquer coisa. Em particular, preserve o trigger único de versão, RLS por setor, RPCs privadas, histórico de eventos e tipos gerados.
4. Consulte os \`SKILL.md\` reais das skills pertinentes já disponíveis: \`supabase\`, \`supabase-postgres-best-practices\`, \`react-best-practices\`/ \`vercel-react-best-practices\`, \`frontend-design\`, \`web-design-guidelines\` e, quando houver trabalho de câmera/arquivos/PWA, \`pwa-development\`. Não reinstale skills existentes. \`composition-patterns\` não está instalada; não presuma que esteja.
5. Use apenas Supabase local e dados fictícios. Se documentos e implementação divergirem, registre a divergência e não altere silenciosamente decisões aprovadas.

## 2. Objetivo e resultado esperado

Completar o ciclo operacional das OS já conectadas ao banco: iniciar, pausar, retomar, concluir diretamente, registrar diagnóstico/observações/serviço executado, participantes, materiais e fotos; permitir reabertura de OS concluída somente por gestor; oferecer histórico geral e individual; e manter as permissões impostas no banco.

A interface deve continuar coerente com o sistema visual aprovado da Etapa 2/4, funcionar em desktop e celular e apresentar erros de forma clara. O aplicativo permanece online-first.

## 3. Regras de negócio imutáveis

### 3.1 Transições de status

| De | Para | Ação | Quem |
|---|---|---|---|
| \`aberta\` | \`em_andamento\` | Iniciar | Funcionário do setor ou gestor |
| \`em_andamento\` | \`pausada\` | Pausar; motivo opcional | Funcionário do setor ou gestor |
| \`pausada\` | \`em_andamento\` | Retomar | Funcionário do setor ou gestor |
| \`em_andamento\` | \`concluida\` | Concluir; resumo obrigatório | Funcionário do setor ou gestor |
| \`aberta\`, \`em_andamento\`, \`pausada\` | \`cancelada\` | Cancelar; justificativa obrigatória | Gestor |
| \`concluida\` | \`em_andamento\` | Reabrir; motivo obrigatório | Gestor |

- Não permitir \`aberta → concluida\`, \`pausada → concluida\`, \`cancelada → qualquer estado\` ou outras transições.
- Não existe estado “aguardando validação” nem aprovação do gestor depois da conclusão.
- Cancelamento permanece final e irreversível. Somente conclusão pode ser reaberta.
- Reabertura deve registrar motivo, ator e timestamp do servidor; a OS retorna a \`em_andamento\`, não a \`aberta\`.
- Pausa admite motivo opcional. Motivo de reabertura deve ter no mínimo 3 caracteres e limite máximo razoável (até 500).
- Todas as operações devem validar status de origem e versão esperada no banco, em uma transação. Em concorrência, somente uma operação incompatível pode vencer; as demais recebem conflito e a interface atualiza a OS.
- O trigger existente deve continuar sendo o único responsável por incrementar \`version\` exatamente uma vez por UPDATE. RPCs não incrementam a versão manualmente.

### 3.2 Quem pode executar

- Gestor ativo, com senha temporária já trocada, pode executar OS de qualquer setor quando participar do serviço.
- Funcionário ativo, liberado no app e pertencente ao setor da OS, pode executar somente OS daquele setor.
- Perfil ausente, inativo, com troca de senha pendente ou setor inativo não pode ler nem executar, mesmo com JWT ainda válido.
- Papel e setor vêm de \`profiles\`, nunca do frontend ou de \`user_metadata\`.
- O ator de cada ação é sempre \`auth.uid()\`; data/hora sempre do servidor.

### 3.3 Participantes

- Quem realiza uma ação operacional entra automaticamente como participante da OS, na mesma transação da ação.
- Considere ações operacionais: iniciar, pausar, retomar, salvar dados de execução, adicionar material, enviar foto e concluir.
- Gestor pode adicionar funcionário ativo do setor da OS.
- Funcionário só pode adicionar colegas ativos do setor da OS se já for participante daquela OS.
- Não permitir participante de outro setor, usuário inativo, duplicidade ou inclusão pelo cliente de papel/setor forjado.
- Persistir origem (\`acao\` ou \`manual\`), quem adicionou e timestamp. A participação é histórica; desativar usuário não apaga registros.
- Não implementar atribuição individual obrigatória nem remover participantes.

### 3.4 Diagnóstico, observações e conclusão

- Disponibilizar campos de diagnóstico e observações durante OS em andamento ou pausada, com salvamento explícito e indicação de sucesso/erro.
- Gestor e funcionários autorizados do setor podem registrar essas informações.
- A descrição do serviço executado é obrigatória para concluir: mínimo 10 caracteres, com limite máximo validado no frontend e banco.
- A conclusão deve gravar resumo, autor e data/hora, criar evento \`concluida\`, registrar participante e persistir o relatório na mesma transação.
- O gestor ou funcionário autorizado conclui diretamente; não criar etapa de aprovação.
- Como uma OS concluída pode ser reaberta, preservar cada ciclo de conclusão como registro histórico imutável. Uma reabertura jamais pode apagar nem sobrescrever um relatório anterior. Escolha uma modelagem normalizada (por exemplo, tabela append-only de relatórios/ciclos de conclusão) e documente a fonte de verdade; evite duplicação inconsistente de dados.
- Ao reabrir, limpar apenas os campos que representam o ciclo operacional atual, se aplicável; manter relatórios anteriores, eventos, materiais, anexos e participantes.

### 3.5 Materiais

- Materiais são registros informativos da OS, sem estoque, saldo, baixa, compra ou integração externa.
- Campos mínimos: descrição, unidade, quantidade positiva, autor e timestamp.
- Gestor pode adicionar em qualquer setor; funcionário ativo do setor pode adicionar em OS não final.
- Validar limites e quantidade no banco; impedir acesso de outro setor.
- Preservar o registro histórico. Não criar módulo de estoque.

### 3.6 Fotos e Storage

- Bucket privado \`os-fotos\`; formatos JPEG, PNG e WebP; máximo de 5 MB por arquivo e 10 fotos por OS.
- Implementar reserva de metadado \`pending\` antes do upload. A inserção da reserva deve bloquear a linha da OS (\`FOR UPDATE\`) e contar reservas pendentes + anexos prontos para serializar envios simultâneos e impedir a 11ª foto.
- Storage só aceita INSERT de objeto cujo caminho corresponda exatamente a uma reserva pendente autorizada. Não permitir upsert/substituição de caminho.
- Após upload confirmado, marcar metadado como \`ready\`; somente objetos \`ready\` podem ser lidos.
- URLs assinadas com expiração de uma hora; nunca tornar o bucket público nem persistir URL assinada como fonte permanente.
- Gestor envia/remove fotos de qualquer setor. Funcionário ativo envia em OS do próprio setor não final e só remove as próprias fotos enquanto a OS não for final.
- Tentativa de upload sem reserva, caminho de outra OS, MIME/tamanho inválido, 11ª foto e acesso a outro setor deve falhar também pela API/Storage, não só pela interface.
- Tratar falhas parciais: não mostrar sucesso falso, remover objeto/reserva órfã quando possível e documentar rotina segura de limpeza de reservas antigas. Limites devem ser garantidos no Storage e banco, não só no componente.
- No celular, permitir câmera/galeria por input de arquivo compatível; não implementar upload offline. Fotos não entram no cache do Service Worker.

### 3.7 Segurança operacional — decisão pendente P-09

O campo \`requires_safety\` já existe, mas a pendência P-09 em \`docs/13-decisoes-e-pendencias.md\` ainda exige aprovação do usuário sobre o checklist final. A proposta documental é: riscos identificados, precauções adotadas e respostas para EPI adequado, área sinalizada/isolada e energia bloqueada/sinalizada (LOTO), com resposta \`sim\` ou \`nao_se_aplica\`.

- **Não trate essa proposta como aprovada e não escolha silenciosamente rótulos, perguntas ou regras.**
- Antes de implementar a interface e a validação de segurança, apresente ao usuário a proposta exata e peça aprovação explícita.
- Se ainda não houver aprovação, não invente um checklist alternativo nem permita concluir uma OS com \`requires_safety = true\` sem registro. Isole este item como bloqueio de aceite; as demais funcionalidades podem avançar sem declarar a Etapa 5 concluída.
- O registro aprovado deve ser validado no banco na mesma RPC de conclusão. Respostas \`nao_se_aplica\` devem ser explícitas, não equivaler a campo esquecido.
- O app é registro auxiliar e não substitui procedimentos, treinamentos, permissões de trabalho, bloqueio físico ou normas internas.

## 4. Histórico e consultas

- Histórico geral: gestores consultam todas as OS e eventos, com filtros por código, status, setor, prioridade, categoria e período.
- Funcionário consulta OS do próprio setor, inclusive finais, e seu histórico individual das OS em que participou.
- Histórico individual é sempre restrito ao próprio funcionário; gestor pode consultar o histórico de todos e filtrar por funcionário.
- Se uma OS mudar de setor depois de uma participação, preserve o histórico do participante sem conceder acesso amplo ao antigo setor. Use política/RPC de projeção mínima e testes para garantir que a exceção de histórico revele somente OS das quais ele participou.
- Funcionários podem ver apenas ID/nome básico dos participantes da OS que têm direito de consultar; nunca conceder SELECT amplo em \`profiles\`.
- Histórico deve registrar os eventos existentes: \`criada\`, \`iniciada\`, \`pausada\`, \`retomada\`, \`concluida\`, \`cancelada\`, \`reaberta\`, \`setor_alterado\`. Cada evento tem ator e timestamp do servidor; notas só quando aplicáveis.
- A contagem “Concluídas hoje” deve usar o fuso \`America/Sao_Paulo\` e a situação atual: contar uma OS apenas quando estiver atualmente concluída e seu ciclo de conclusão atual tiver ocorrido hoje. Reabertura remove a OS da contagem; nova conclusão volta a contar uma vez. Não contar várias vezes uma OS por ter sido concluída mais de uma vez no mesmo dia.

## 5. Banco, APIs e segurança

- Criar migrations novas; nunca editar migrations já aplicadas.
- Atualizar \`src/types/database.ts\` com tipos gerados a partir do schema local final.
- Todas as tabelas expostas precisam de RLS e GRANTs mínimos; \`anon\` sem acesso.
- Usar RPCs transacionais para iniciar, pausar, retomar, salvar execução, concluir, reabrir, adicionar participante/material e reservar/confirmar/remover foto quando houver invariantes conjuntas.
- Reaproveitar os helpers privados da Etapa 3/4. Funções \`SECURITY DEFINER\` devem ficar no schema \`private\`, usar \`SET search_path = ''\`, referências qualificadas, validação de ator e EXECUTE mínimo.
- Não confiar em botões ocultos, UUIDs, IDs de usuário, status, timestamps, autor ou setor recebidos do cliente.
- Sem DELETE físico de OS, eventos e participantes. Anexos removidos devem ter trilha/metadado coerente com a limpeza do objeto.
- Proteger leituras de anexos, materiais, relatórios, eventos e participantes com a mesma regra de acesso à OS, incluindo a projeção mínima para o histórico individual.
- Implementar controle de concorrência com \`expected_version\` em transições e atualizações que alterem a OS.
- Manter o modelo online-first: bloquear gravações sem conexão e nunca enfileirar alterações silenciosamente para sincronizar depois.

## 6. Interface

- Reutilizar telas e componentes existentes; não redesenhar o produto nem adicionar biblioteca sem necessidade comprovada.
- Detalhe da OS deve apresentar status, ações permitidas para o usuário, diagnóstico/observações, relatório(s) de conclusão, participantes, materiais, fotos e linha do tempo.
- Funcionário/gestor autorizado vê somente ações válidas para o status atual.
- Tela de execução deve tornar simples iniciar, pausar, retomar e concluir; antes de concluir, mostrar claramente campos obrigatórios e validações.
- Reabertura deve exigir justificativa e confirmação clara; somente gestor vê a ação em OS concluída.
- Histórico individual deve ser fácil de encontrar no perfil/navegação existente, sem criar dashboards avançados.
- Upload deve mostrar progresso/erro, quantidade restante (até 10), tamanho permitido e opção de câmera/galeria.
- Estados de carregamento, vazio, erro, offline e conflito de versão; nenhum fallback silencioso para dados de demonstração.
- Preservar visual aprovado, acessibilidade, foco/teclado, feedback de ações e layout móvel de 375 px. Não usar texto crítico dentro de imagens.

## 7. Testes obrigatórios

### Banco/pgTAP e RLS
- Matriz gestor, funcionário do setor, funcionário de outro setor, usuário inativo, usuário com troca de senha pendente e \`anon\`.
- Transições válidas e inválidas; cancelar não reabre; somente gestor reabre concluída com motivo; funcionário não reabre.
- Concluir sem resumo (menos de 10 caracteres) falha; concluir aberta/pausada falha.
- Segurança obrigatória não pode ser ignorada quando P-09 estiver aprovado; enquanto pendente, não simular aprovação.
- Concorrência com duas transições usando a mesma versão: apenas uma vence; outra recebe conflito; versão incrementa uma vez.
- Atores operacionais tornam-se participantes atomicamente; duplicidade é impossível; usuário inativo/outro setor não pode ser adicionado.
- Permissões para adicionar participantes (gestor ou participante); nomes básicos apenas; sem vazamento de perfis.
- Histórico individual só retorna OS participadas pelo próprio funcionário; gestor pode consultar todos.
- Materiais: quantidade positiva, acesso por setor, sem saldo/estoque.
- Eventos e relatórios de conclusão preservados após reabertura; eventos imutáveis e sem DELETE.
- Contagem “Concluídas hoje” correta no limite do dia São Paulo, sem duplicar uma OS.

### Storage
- Bucket privado; leitura só de anexos prontos e OS autorizadas.
- Bloquear upload sem reserva, caminho divergente, upsert, arquivo maior que 5 MB e MIME não permitido.
- Dez fotos aceitas; 11ª rejeitada, inclusive sob concorrência.
- Funcionário de outro setor não envia, lista nem baixa; funcionário só remove foto própria em OS não final; gestor pode remover em qualquer setor.
- Falha entre reserva/upload/confirmação não produz sucesso falso nem objeto/metadado órfão permanente.

### Frontend/E2E
- Fluxo completo: gestor abre OS → funcionário inicia → pausa → retoma → salva diagnóstico/observações → registra material/foto → conclui com resumo → OS aparece no histórico geral e individual.
- Gestor reabre com justificativa → novo ciclo de execução → nova conclusão, preservando relatório anterior.
- Cancelamento continua exclusivo do gestor.
- Funcionário de outro setor não vê nem acessa dados por URL/API.
- Perfil inativo perde acesso mesmo com sessão/JWT ainda presente.
- Testar celular 375 px, desktop, câmera/galeria quando suportado, perda/retorno de rede e ausência de erros no console.
- Typecheck, oxlint, build e reset/migrations/testes em Supabase local limpo.

## 8. Fora do escopo

- Gestão real de usuários pela tela demonstrativa (integração com \`admin-users\`), salvo mudança expressa do usuário.
- Estoque, saldo, compras, fornecedores, equipamentos, preventiva, QR Code, ocorrências sem OS.
- Notificações, Realtime, offline completo/sincronização, relatórios avançados ou analytics.
- Hospedagem, domínio, SMTP, projeto remoto, produção, piloto, distribuição pública ou deploy.
- Dados reais, nomes/e-mails reais, credenciais, senhas temporárias reais, fotos operacionais ou segredos.
- Etapa 6 ou qualquer trabalho não solicitado.

## 9. Skills e eficiência

- Ler somente as skills pertinentes já instaladas, citando no relatório quais arquivos \`SKILL.md\` foram realmente consultados.
- Prioridade: Supabase/Postgres para schema, RLS, Storage, transações e concorrência; React Best Practices e Frontend Design/Web Design Guidelines para integração UI; PWA Development apenas para fluxos de arquivo/câmera e comportamento online-first.
- Não instalar dependências/skills redundantes, não introduzir Next.js, não reescrever stack e não ler o repositório inteiro por padrão.
- Seguir \`docs/15-economia-de-tokens.md\`: sessão nova por etapa, leitura seletiva, testes essenciais sem repetições desnecessárias.

## 10. Critérios de conclusão e handoff

A Etapa 5 só poderá ser declarada concluída quando:
1. transições e permissões estiverem impostas no banco e cobertas por testes;
2. diagnóstico, observações, conclusão direta e reabertura preservarem todos os ciclos;
3. participantes automáticos/manuais e histórico individual funcionarem sem vazamento;
4. materiais e fotos estiverem persistidos e protegidos por RLS/Storage, respeitando os limites;
5. a decisão P-09 estiver aprovada e aplicada corretamente, ou a etapa for explicitamente registrada como parcialmente bloqueada;
6. E2E, TypeScript, oxlint, build e testes locais limpos passarem;
7. documentação, modelo de dados, roadmap e estado atual refletirem o que foi realmente implementado.

Ao terminar, apresente um relatório curto com resultado, arquivos, testes, pendências, skills consultadas e SHA completo do commit. Atualize o handoff. Faça commit na \`main\` conforme instrução da etapa, sem deploy. Pare e aguarde aprovação.