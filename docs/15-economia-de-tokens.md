# 15 — Economia de tokens (regra obrigatória)

O usuário quer minimizar o consumo de tokens no Claude Code. Esta política vale para todas as sessões e etapas do OS ARENA.

## 1. Estratégia de sessões
- Abrir uma sessão nova do Claude Code para cada etapa principal.
- Não manter uma conversa longa com todo o histórico de desenvolvimento.
- Iniciar a sessão a partir do repositório OS ARENA atualizado.
- A sessão nova deve usar o GitHub/documentação como memória, não pedir ao usuário para colar novamente o plano.

## 2. Contexto seletivo
- Ler `CLAUDE.md` e `docs/16-estado-atual.md` no início.
- Ler somente o documento da etapa atual e suas dependências.
- Consultar pendências/decisões apenas quando relevantes.
- Não ler o repositório inteiro por padrão.
- Não pedir para o agente resumir todo o projeto no começo de cada sessão.
- Não recarregar todas as skills; consultar somente as skills pertinentes e seus arquivos de instrução reais.

## 3. Prompts curtos
- Os prompts devem apontar para os arquivos do GitHub: “Leia o documento da Etapa X e execute somente essa etapa”.
- Evitar copiar integralmente o escopo, arquitetura ou histórico no prompt quando já estiverem documentados.
- Não solicitar explicações longas, brainstorming amplo ou alternativas já resolvidas.
- Uma instrução por tarefa, com objetivo e critério de aceite.

## 4. Execução econômica
- Inspecionar arquivos específicos antes de abrir arquivos grandes.
- Usar buscas pontuais em vez de despejar diretórios inteiros.
- Evitar dependências, abstrações, componentes ou ferramentas não necessárias.
- Não duplicar funcionalidades nem instalar skills sobrepostas.
- Não fazer pesquisa web ampla se documentação oficial atual ou código existente responder à pergunta.
- Não executar verificações pesadas repetidas sem mudança relevante.
- Agrupar tarefas realmente relacionadas, sem juntar etapas independentes.

## 5. Respostas do Claude
Ao terminar, responder de forma concisa, contendo somente:
1. resultado da etapa;
2. arquivos alterados;
3. testes/verificações e resultado;
4. pendências ou bloqueios;
5. confirmação de que parou antes da próxima etapa.

Não reproduzir arquivos inteiros no chat. Não repetir decisões já registradas. Não escrever relatórios longos quando uma lista curta for suficiente.

## 6. Handoff entre sessões
Ao final de cada etapa:
- Atualizar `docs/16-estado-atual.md` com resumo de até aproximadamente 15 linhas.
- Atualizar o roadmap e o registro de decisões somente se o estado/decisão mudou.
- Deixar próximo passo em uma frase.
- Registrar links/SHAs de commits relevantes, se disponíveis.
- Não manter cópias extensas do mesmo conteúdo em vários arquivos.

## 7. Cuidados
Economizar tokens não pode justificar pular testes essenciais, ignorar segurança, deixar de ler instruções de skill relevantes ou fazer alterações sem entender o impacto. Priorizar contexto pequeno, não qualidade baixa.

## 8. Modelo de prompt mínimo
“Leia `CLAUDE.md`, `docs/16-estado-atual.md` e apenas os documentos necessários para a Etapa X. Execute exclusivamente `prompts/etapa-X.md`. Use as skills pertinentes, preserve as decisões e siga `docs/15-economia-de-tokens.md`. Ao terminar, atualize o estado curto, apresente arquivos/testes/pendências e pare para aprovação.”