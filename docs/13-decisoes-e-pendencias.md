# 13 — Decisões e pendências

## Decisões confirmadas pelo usuário
- Nome OS ARENA; equipe inicial com 2 gestores e 6 funcionários.
- Somente gestores abrem e distribuem OS por setor.
- Funcionários executam OS do próprio setor.
- Cada funcionário pertence a **um único setor**.
- Funcionário consulta OS do próprio setor, inclusive concluídas/canceladas; histórico individual completo é próprio. Gestores consultam todos. Funcionários veem apenas nomes básicos de colegas para identificar participantes.
- Gestores também podem executar OS de qualquer setor quando participarem.
- Participantes: ator das ações operacionais entra automaticamente; gestor ou participante pode adicionar colega ativo do setor da OS.
- Descrição do serviço executado é obrigatória para concluir (mínimo 10 caracteres).
- OS concluída pode ser reaberta somente por gestor, com justificativa.
- Cadastro por senha temporária gerada pelo gestor/servidor; troca obrigatória no primeiro acesso. Sem depender de SMTP para o cadastro inicial.
- Sem validação do gestor após conclusão e sem trilha complexa de cada alteração.
- Histórico geral e individual por funcionário.
- Foco da V1 exclusivamente em OS; módulos maiores ficam para futuro/outros apps.
- Segurança operacional simples na V1, ativada por OS quando necessária.
- PWA instalável; economia de tokens; sessão nova por etapa.
- Repositório GitHub permanece **público por decisão do usuário**, por enquanto.

## Decisões técnicas da Etapa 1 (especificadas; aprovadas em princípio, sujeitas à revisão)
| # | Decisão | Doc |
|---|---|---|
| T-01 | React + TS + Vite + PWA; Supabase | 07 |
| T-02 | Chave publicável no frontend; secreta só no servidor | 07 |
| T-03 | Papel/ativo/setor lidos do banco; sem autorização por user_metadata | 07 |
| T-04 | Um único setor por funcionário via profiles.sector_id; gestor pode ficar sem setor | 06 |
| T-05 | Código OS-AAAA-NNNN com contador anual transacional + UNIQUE | 06 |
| T-06 | RPCs de transição com concorrência por version; trigger é o único incremento da versão | 06 |
| T-07 | Eventos mínimos por trigger, sem auditoria de campos | 06 |
| T-08 | Participantes automáticos por ação e inclusão manual por gestor/participante | 06 |
| T-09 | Bucket privado; reserva pending antes do upload; limite robusto 5 MB e 10 fotos por OS | 06/07 |
| T-10 | PWA online-first; cache apenas app shell, API NetworkOnly | 07 |
| T-11 | Gestão de usuários via Edge Function; senha temporária e troca no primeiro acesso | 07 |
| T-12 | Sem DELETE de OS, eventos e participantes | 06 |
| T-13 | pgTAP, Vitest, Playwright e Supabase local | 11 |
| T-14 | Realtime, push e offline completo fora da V1 | 07 |

## Pendências restantes
| # | Pergunta/definição | Bloqueia |
|---|---|---|
| P-01 | Nomes reais dos setores | Seed; pode usar dados fictícios no início |
| P-06 | Categorias iniciais (proposta: Elétrica, Hidráulica, Civil, Climatização, Limpeza, Outros) | Seed; pode iniciar com fictícias |
| P-07 | Confirmar prioridades baixa/normal/alta/urgente | Enum; recomendação técnica é manter as quatro |
| P-08 | Lista inicial de locais físicos | Seed; pode usar valores fictícios |
| P-09 | Aprovar checklist de segurança (EPI, área isolada/sinalizada, energia bloqueada/sinalizada) | Conteúdo final da tela; até a aprovação, a Etapa 5 bloqueia no banco e na interface a conclusão de OS com `requires_safety` e impede desmarcar a exigência de uma OS já marcada |
| P-13 | Modelos de celular e sistema operacional dos oito usuários | Testes de piloto |
| P-14 | Hospedagem, domínio e SMTP para recuperação por e-mail (não necessário para senha temporária inicial) | Piloto |
| P-12 | Ocorrência sem OS | Fora da V1; não bloqueia |

## Observações
- Repositório público é uma decisão deliberada temporária. Nunca commitar segredos, dados ou fotos reais.
- Node: documentação do Vite 8 requer Node 20.19+ ou 22.12+; escolher versão LTS compatível na configuração do projeto.
- Não transformar propostas de categorias/prioridades/locais em decisões do usuário sem confirmação.
- Nenhuma pendência acima impede fechar arquitetura documental e iniciar a fundação com dados fictícios, desde que checklist de segurança não seja ativado até definição final.
