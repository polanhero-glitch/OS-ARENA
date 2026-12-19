# 00 — Governança e estado

## Fonte de verdade
Este repositório é a referência principal do OS ARENA. Em caso de conflito entre conversa, memória e documentos:
1. Consulte `docs/14-registro-de-decisoes.md`.
2. Verifique data, escopo e autorização explícita.
3. Não converta pendência ou sugestão em decisão.
4. Atualize `docs/13-decisoes-e-pendencias.md` e `docs/16-estado-atual.md` quando o estado mudar.

## Identidade
- Nome: OS ARENA.
- Público inicial: 2 gestores e 6 funcionários.
- Objetivo: organizar ordens de serviço da equipe de manutenção.
- Plataforma: PWA instalável, em português brasileiro.
- V1: abertura, distribuição, execução, conclusão e históricos de OS.
- Repositório: `polanhero-glitch/OS-ARENA`, branch `main`; público por decisão D-016.

## Estado por etapa
| Etapa | Estado | Observação |
|---|---|---|
| Etapas 0–5 | Aprovadas | Implementação e testes documentados em `docs/16-estado-atual.md`. |
| Etapa 6 — PWA e qualidade | Aprovada e publicada | Commit final `d28f910df398b41949c72f68e67442e4459a464b`. |
| Etapa 7 — Homologação/pré-piloto | Em execução | Especificação aprovada; Fase A concluída; G1 autorizado e infraestrutura inicial configurada. |
| G2 — Início dos testes físicos | Não liberado | PT-01..PT-08 precisam de evidência suficiente; ver `docs/19-homologacao.md`. |
| G3 — Homologação aprovada | Não aprovado | Exige revisão explícita do proprietário. |
| G4 — Piloto | Não autorizado | Gate próprio; não iniciar nem cadastrar funcionários reais sem autorização específica. |

## Regras dos gates
- A autorização G1 abrange somente a infraestrutura de homologação e os ajustes explicitamente aprovados.
- G2 libera testes físicos com aparelhos reais disponibilizados pelo proprietário e contas/dados fictícios.
- G3 é aprovação formal da homologação pelo proprietário.
- G4 é autorização separada para piloto. Não é consequência automática de G1, G2 ou G3.
- Produção e deploy de produção exigem autorização própria, fora da Etapa 7.

## Processo por sessão
- Abrir uma sessão nova do Claude Code por etapa/fase relevante para economizar tokens.
- Antes de agir, conferir repositório, branch, remoto e estado local; sincronizar sem descartar trabalho.
- Ler `CLAUDE.md`, `docs/16-estado-atual.md`, `docs/15-economia-de-tokens.md` e apenas os documentos da fase.
- Consultar skills instaladas lendo os arquivos `SKILL.md` reais; não reinstalar sem necessidade.
- Executar somente o escopo autorizado; testar, documentar e parar no próximo gate.
- Não repetir perguntas já respondidas nos documentos.

## Regras de mudança
Mudança em decisão confirmada exige registrar decisão anterior, proposta nova, motivo, impacto em telas/dados/permissões/testes e autorização do proprietário. Não apagar o histórico.

## Privacidade e segurança
- O repositório permanece público por decisão do proprietário (D-016).
- Nunca versionar segredos, chaves, tokens, senhas temporárias, arquivos `.env`, dados reais de funcionários, fotos operacionais ou dados internos sensíveis.
- A homologação usa dados fictícios. Não copiar dados reais para ela.
- Segredos do Supabase ficam somente no gerenciador de Secrets do projeto; o Git registra apenas o nome da variável e seu propósito, nunca o valor.
- Não criar endpoint público de bootstrap do primeiro gestor.
