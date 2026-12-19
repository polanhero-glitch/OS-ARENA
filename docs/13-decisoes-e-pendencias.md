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
- Por decisão explícita do usuário em 18/12/2026, checklist, formulário e registro de segurança operacional não fazem parte da V1. Procedimentos reais de segurança permanecem fora do aplicativo.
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
| P-13 | Modelos de celular e sistema operacional dos aparelhos que serão disponibilizados para os testes | Testes físicos Android/Chrome e iPhone/Safari; matriz em `docs/20-matriz-aparelhos.md` |
| P-14 | Decisões de infraestrutura ainda não fechadas: política/local de backup e retenção, teste de restauração, SMTP (se recuperação por e-mail for exigida), canal/responsável de suporte e procedimento do primeiro gestor remoto | G2/G3 e eventual piloto |
| P-12 | Ocorrência sem OS | Fora da V1; não bloqueia |

## Observações
- Repositório público é uma decisão deliberada temporária. Nunca commitar segredos, dados ou fotos reais.
- Node: documentação do Vite 8 requer Node 20.19+ ou 22.12+; escolher versão LTS compatível na configuração do projeto.
- Não transformar propostas de categorias/prioridades/locais em decisões do usuário sem confirmação.
- A decisão P-09 está encerrada: o checklist não deve ser ativado nem implementado na V1. A conclusão de OS depende apenas das regras operacionais definidas no escopo.


## Estado da Etapa 7 — 18/12/2026
### Decisões de infraestrutura já tomadas
- Hospedagem de homologação: Cloudflare Pages, plano Free; projeto `os-arena-homologacao`.
- Repositório conectado: `polanhero-glitch/OS-ARENA`, branch `main`; deploy automático.
- URL temporária HTTPS: `https://os-arena-homologacao.pages.dev`.
- Build de homologação: `npm run build`, diretório `dist`.
- Variáveis de build verificadas no ambiente Production do Pages: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` presentes; `VITE_DEMO_MODE=false`. Os valores das chaves não são registrados no Git.
- Backend de homologação: Supabase Free, projeto exclusivo `os-arena-homologacao`, região `sa-east-1` (São Paulo), ref `obgeyxzlixdaoqvageaw`.
- Custo cotado para criação do projeto Supabase: US$ 0/mês; nenhum upgrade ou plano pago autorizado.
- Sem domínio próprio e sem SMTP personalizado configurados até esta atualização.
- Cadastro público Auth desligado; Site URL e Redirect URL restritas ao endereço HTTPS de homologação.
- Edge Function `admin-users` com JWT obrigatório; segredo `ADMIN_USERS_ALLOWED_ORIGINS` criado no Supabase contendo apenas a origem de homologação. O valor não é versionado.

### Pendências de P-14
- Definir armazenamento externo, retenção e responsável pelos backups.
- Executar backup e restauração em ambiente descartável, incluindo verificação separada dos objetos de Storage.
- Definir se recuperação por e-mail é necessária e, somente se for, avaliar SMTP próprio.
- Definir canal/responsável pelo suporte de homologação.
- Documentar e executar com segurança o bootstrap do primeiro gestor remoto. O script atual é local; não criar endpoint público.
- Confirmar custos/limites recorrentes quando necessário; plano Free não equivale a garantia de disponibilidade ou backup gerenciado.

### P-13 e gates
- Todos os testes AND-01..AND-13 e IOS-01..IOS-12 estão inicialmente como **Não executado** em `docs/20-matriz-aparelhos.md`.
- Nenhuma conta de funcionário real, OS real ou dado operacional real foi criado/importado.
- G2, G3 e G4 permanecem não aprovados/não autorizados. A criação do ambiente não libera automaticamente testes físicos ou piloto.


## Atualização de homologação — 18/12/2026
- G1 autorizado e ambiente gratuito criado: Cloudflare Pages Free + Supabase Free; ver `docs/19-homologacao.md`.
- Seed fictício remoto aplicado: 4 setores, 5 categorias e 5 locais.
- Um gestor fictício `gestor.homologacao@os-arena.test` criado e validado; senha temporária entregue fora do Git, troca obrigatória ativa.
- Funcionários fictícios ainda não criados; isolamento real entre setores ainda não testado no remoto.
- CORS configurado para a origem exata; preflight positivo/negativo comprovado em 19/12/2026 (ver `docs/19-homologacao.md` §12).
- Supabase Free não inclui backup gerenciado; dump e cópia Storage manuais + restauração descartável pendentes.
- Histórico de migrations remoto reconciliado em 19/12/2026 sem reexecutar SQL (ver `docs/19-homologacao.md` §11).
- Proteção contra senhas vazadas desativada é limitação do plano Free (recurso Supabase Pro+).
