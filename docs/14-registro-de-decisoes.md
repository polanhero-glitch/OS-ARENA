# 14 — Registro de decisões

| Data | ID | Decisão/acontecimento | Impacto |
|---|---|---|---|
| 17/12/2026 | D-001 | Nome OS ARENA | Nome em docs e interface. |
| 17/12/2026 | D-002 | Equipe inicial 2 gestores e 6 funcionários | Oito contas iniciais. |
| 17/12/2026 | D-003 | Somente gestores abrem OS | Não criar abertura para funcionários na V1. |
| 17/12/2026 | D-004 | Distribuição por setor | Sem atribuição individual obrigatória. |
| 17/12/2026 | D-005 | Sem validação pós-conclusão | Funcionário autorizado conclui diretamente. |
| 17/12/2026 | D-006 | Histórico geral e histórico individual | Perfil mostra participação/execução, sem auditoria completa. |
| 17/12/2026 | D-007 | Foco exclusivo em OS | Estoque, preventiva, equipamentos e módulos grandes ficam futuros/outros apps. |
| 17/12/2026 | D-008 | Localização simples na V1 | Mapa/hierarquia podem vir depois. |
| 17/12/2026 | D-009 | Segurança operacional na V1 de forma proporcional | Decisão original de checklist simples por OS; **substituída em 18/12/2026 pela D-017**, por decisão expressa do usuário. |
| 17/12/2026 | D-010 | PWA no lugar de app nativo | Direção React/Vite. |
| 17/12/2026 | D-011 | Seis skills iniciais selecionadas | Supabase, Postgres, React, Frontend Design, Web Guidelines, PWA. |
| 17/12/2026 | D-012 | Uma sessão do Claude Code por etapa | Reduz contexto acumulado; usar GitHub/docs como memória. |
| 17/12/2026 | D-013 | Economia de tokens deve ser priorizada | Prompts curtos, leitura seletiva e saídas objetivas. |
| 17/12/2026 | D-014 | Funcionário pertence a exatamente um setor | Modelar em profiles.sector_id; não usar N:N. |
| 17/12/2026 | D-015 | Aceitas recomendações P-03, P-04, P-05, P-10, P-11 e P-16 | Permissões, participantes, conclusão, reabertura e senha temporária conforme doc 13. |
| 17/12/2026 | D-016 | Repositório permanece público por enquanto | Não incluir segredos, dados pessoais reais nem informações operacionais sensíveis. |
| 18/12/2026 | D-017 | Checklist e registro de segurança fora da V1 | Por decisão do usuário, OS ARENA não terá checklist, formulário ou registro de segurança operacional na V1. Retirar o campo `requires_safety` e os bloqueios associados; procedimentos de segurança do trabalho permanecem fora do aplicativo. |
| 18/12/2026 | D-018 | Autorizar preparação técnica local da Etapa 6 | PWA, qualidade e preparação pré-piloto podem avançar em ambiente local. Piloto real, projeto remoto, hospedagem, domínio, SMTP, produção e deploy continuam exigindo autorização específica. |

## Regra
Adicionar novas decisões com data e ID sequencial. Se uma decisão mudar, não apagar a antiga: registrar a substituição, motivo e impacto.
