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

| 18/12/2026 | D-021 | Especificação da Etapa 7 aprovada; a aprovação libera somente a Fase A documental/local. G1–G4 continuam gates independentes, com autorização expressa própria. | Preparar homologação e matriz sem iniciar piloto ou produção. |
| 18/12/2026 | D-022 | Proprietário autorizou G1 usando planos gratuitos: Cloudflare Pages Free e Supabase Free; projeto Supabase de homologação em São Paulo (`sa-east-1)); endereço temporário `pages.dev`; custo de criação do projeto Supabase cotado em US$ 0/mês. | Criar/configurar apenas homologação. Nenhum serviço pago, upgrade, dado real, piloto ou produção autorizado. |
| 18/12/2026 | D-023 | Configuração de segurança do ambiente de homologação concluída: signup público desligado; Site URL e Redirect URLs limitadas ao domínio HTTPS do Pages; segredo CORS da `admin-users` definido para a origem exata do Pages. | Reduz superfície de cadastro e restringe CORS. Testes positivos/negativos de CORS ainda precisam ser evidenciados antes de G2. |

## Registro operacional — Etapa 7
- Projeto Supabase: `os-arena-homologacao` (`obgeyxzlixdaoqvageaw`), região `sa-east-1`, status verificado `ACTIVE_HEALTHY`.
- Hospedagem: Cloudflare Pages `os-arena-homologacao`, produção da hospedagem apontando para o branch `main`; deploy verificado no commit `d28f910df398b41949c72f68e67442e4459a464b`.
- Configurações atuais, testes e pendências estão em `docs/19-homologacao.md`.
- Matriz física: `docs/20-matriz-aparelhos.md`; nenhum caso foi executado.
- Não registrar valores de segredos, tokens, chaves, senhas ou hashes derivados deles neste arquivo.

| 18/12/2026 | D-024 | Preparação da homologação com dados exclusivamente fictícios: seed dos catálogos e criação de um único gestor de teste com troca obrigatória de senha. | Permite validar login e catálogo sem inserir dados reais. A senha temporária não é versionada; funcionários de teste e isolamento entre setores continuam pendentes. |
