# 13 — Decisões e pendências

## Confirmadas (usuário)
- Nome OS ARENA; 2 gestores e 6 funcionários.
- Somente gestores abrem e distribuem OS, por setor; funcionários do setor executam.
- Sem validação do gestor após conclusão; sem trilha complexa.
- Histórico geral e histórico individual.
- Foco em OS; localização avançada no futuro.
- Segurança operacional simples na V1.
- PWA instalável; economia de tokens; sessão nova por etapa.

## Decisões técnicas da Etapa 1 (aguardando aprovação)
| # | Decisão | Doc |
|---|---|---|
| T-01 | Stack validada: React 19.3 + TS + Vite 8 + vite-plugin-pwa 2 + React Router + TanStack Query + react-hook-form/zod + Supabase | 07 |
| T-02 | Chave publicável no frontend; chave secreta só em Edge Function; nada de `anon`/`service_role` legadas | 07 |
| T-03 | Papel/setor/ativo lidos do banco por funções em schema `private`; sem Custom Access Token Hook | 07 |
| T-04 | Vínculo usuário–setor N:N (suporta 1 ou vários) | 06 |
| T-05 | Código `OS-AAAA-NNNN` por contador anual com upsert transacional + UNIQUE | 06 |
| T-06 | Transições por RPCs `SECURITY INVOKER` + trigger guarda + `version` (concorrência) | 06 |
| T-07 | Eventos mínimos gravados por trigger; sem auditoria de campos | 06 |
| T-08 | Participantes automáticos por ação; histórico individual derivado deles | 06 |
| T-09 | Bucket privado, 5 MB, jpeg/png/webp, 10 fotos/OS, URL assinada 1 h, compressão no cliente | 07 |
| T-10 | PWA online-first: precache do shell, API em NetworkOnly, `registerType: 'prompt'` | 07 |
| T-11 | Gestão de usuários por Edge Function `admin-users`; desativação = `active=false` + ban + sign-out | 07 |
| T-12 | Sem DELETE de OS, eventos e participantes | 06 |
| T-13 | Testes: pgTAP (RLS), Vitest, Playwright, Supabase local | 11 |
| T-14 | Realtime, push e offline fora da V1; refetch em foco/60 s | 07 |

## Perguntas ao usuário (proposta entre parênteses)
| # | Pergunta | Bloqueia |
|---|---|---|
| P-01 | Nomes reais dos setores? | Seed (Etapa 2 pode usar fictícios) |
| P-02 | Funcionário em vários setores? (sim, modelo já suporta) | Não |
| P-03 | Funcionário vê OS concluídas de todo o setor e perfis dos colegas? (sim às OS; perfil de colega só nome) | RLS |
| P-04 | Gestor pode executar (iniciar/concluir)? (sim) | RLS |
| P-05 | Quem adiciona participantes? (qualquer participante da OS e gestor) | RLS |
| P-06 | Lista inicial de categorias? (ex.: Elétrica, Hidráulica, Civil, Climatização, Limpeza, Outros) | Seed |
| P-07 | Prioridades baixa/normal/alta/urgente? (sim) | Enum |
| P-08 | Local: lista + complemento livre? (sim) e lista inicial | Seed |
| P-09 | Itens do checklist de segurança e quem ativa (gestor por OS)? | Conteúdo |
| P-10 | Descrição do serviço obrigatória para concluir? (sim, ≥10 caracteres) | Regra |
| P-11 | Reabrir OS concluída? (sim, só gestor, com motivo) | Regra |
| P-12 | Ocorrência sem OS | Fora da V1 |
| P-13 | Modelos de celular/sistemas dos 8 usuários | Testes de piloto |
| P-14 | Hospedagem, domínio e SMTP para e-mails | Piloto |
| P-15 | Repositório: hoje está **público** no GitHub. Tornar privado? (recomendado) | Não, mas urgente |
| P-16 | Criar conta por convite por e-mail ou por senha temporária definida pelo gestor? (senha temporária com troca no 1º acesso, evita SMTP no início) | Edge Function |

Não adivinhar respostas; propostas só valem após aprovação.
