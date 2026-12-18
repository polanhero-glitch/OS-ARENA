# 00 — Governança e estado

## Fonte de verdade
Este repositório é a referência principal. Quando houver conflito entre conversa, memória do agente e documentos:
1. Consulte o registro de decisões (14).
2. Verifique a data e se houve confirmação explícita do usuário.
3. Não escolha por suposição.
4. Registre a pendência (13) e pergunte apenas se a decisão bloquear a etapa atual.

## Identidade
- Nome: OS ARENA.
- Público inicial: 2 gestores e 6 funcionários.
- Objetivo: organizar ordens de serviço da equipe de manutenção.
- Plataforma: PWA instalável, acessada por HTTPS.
- Idioma: português brasileiro.
- Estado: planejamento; implementação não iniciada.

## Estado por etapa
| Etapa | Estado | Observação |
|---|---|---|
| Definição do problema e público | Concluída | Equipe de 8 pessoas. |
| Definição do fluxo | Concluída | Gestores abrem; distribuição por setor. |
| Escolha da direção PWA | Escolhida como direção | Detalhes técnicos serão validados na Etapa 1. |
| Seleção de skills | Seleção inicial concluída | Instalação/inspeção pendente pelo Claude Code. |
| Repositório GitHub | Criado | `polanhero-glitch/OS-ARENA`; confirmar privacidade. |
| Etapa 1 — especificação/arquitetura | Próxima | Não iniciada; prompt em `prompts/etapa-1-especificacao-arquitetura.md`. |
| Etapas 2–6 | Não iniciadas | Dependem das aprovações anteriores. |

## Processo por sessão
- O usuário pretende abrir uma sessão nova do Claude Code para cada etapa.
- Ao começar, sincronizar a branch de trabalho com o GitHub e ler apenas instruções e documentos relevantes.
- Não reconstruir o plano inteiro em cada sessão.
- Ao terminar, atualizar o estado curto e deixar um handoff conciso para a próxima sessão.
- Uma nova sessão não autoriza avançar para a etapa seguinte.

## Regras de mudança
Mudança em decisão confirmada exige: decisão anterior, proposta nova, motivo, impacto em telas/dados/permissões/testes e confirmação do usuário. Nunca apagar o histórico da decisão substituída.

## Privacidade e segurança
Recomendação: manter o repositório privado. Não adicionar nomes de funcionários, dados operacionais reais, credenciais, chaves, tokens ou arquivos `.env`.
