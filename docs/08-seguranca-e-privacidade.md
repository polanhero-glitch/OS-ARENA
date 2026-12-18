# 08 — Segurança e privacidade

## Princípios
Contas individuais, sem cadastro público, menor privilégio, autorização no banco, dados mínimos, segredos fora do Git, fotos só para quem acessa a OS.

## Supabase — regras obrigatórias
- Signup público desabilitado; login anônimo desabilitado.
- Frontend usa só a chave publicável; chave secreta apenas nos secrets da Edge Function.
- RLS habilitada em **todas** as tabelas de `public`; `GRANT` explícito só a `authenticated`, por tabela e operação; nada a `anon`.
- Políticas sempre `TO authenticated` **e** com predicado (`private.is_active()` + papel/setor); nunca só "autenticado".
- UPDATE com `USING` e `WITH CHECK`; lembrar que UPDATE exige política de SELECT.
- `auth.uid()` sempre como `(select auth.uid())`.
- Funções `SECURITY DEFINER` só no schema `private`, com `search_path=''`, verificação de `auth.uid()` e `EXECUTE` revogado de `PUBLIC`/`anon`. RPCs públicas são `SECURITY INVOKER`.
- Views, se houver, `with (security_invoker = true)`.
- Nunca `user_metadata` para autorização.
- Rodar `supabase db advisors` antes de cada migration ser commitada.

## Políticas por tabela (resumo)
| Tabela | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | ativos: todos os perfis (nome/papel) | — (Edge Function) | — (Edge Function) | — |
| sectors, categories, locations | ativos | gestor | gestor | — |
| user_sectors | próprio; gestor todos | — (Edge Function) | — | — (Edge Function) |
| work_orders | gestor; ou `in_sector(sector_id)` | gestor | gestor (não final) ou setor (em andamento/pausada; trigger limita colunas) | — |
| participants / events | se `can_access_wo` | participants: regra RF-13; events: só trigger | — | participants manuais: quem incluiu/gestor |
| materials | se `can_access_wo` | setor/gestor, OS não final | autor/gestor | autor/gestor |
| attachments | se `can_access_wo` | setor/gestor, OS não final | — | autor/gestor |
| storage.objects (`os-fotos`) | `can_access_wo(pasta)` | idem + OS não final | — | autor/gestor |

## Ameaças e mitigação
| Ameaça | Mitigação |
|---|---|
| Funcionário cria/edita OS via API | política INSERT só gestor; trigger de colunas |
| Funcionário altera papel/setor | sem grant de escrita em profiles/user_sectors |
| Acesso a setor alheio | `in_sector` em todas as políticas, inclusive Storage |
| Usuário desativado com token válido | `is_active()` em toda política + ban + sign-out global |
| Link de foto vazado | bucket privado, URL assinada de 1 h |
| Upload abusivo | limite de tamanho/MIME no bucket, 10 por OS |
| Duplo envio / concorrência | UUID do cliente; `version` nas RPCs |
| Vazamento em erro/log | mensagens genéricas; sem dados pessoais em logs |

## Segurança operacional (no produto)
Bloco opcional por OS (doc 02); texto de aviso fixo: "Este registro não substitui procedimentos, treinamentos e permissões de trabalho da arena."

## Privacidade
Dados pessoais limitados a nome, e-mail e participação em OS. Seed e testes com dados fictícios. Fotos devem evitar pessoas identificáveis (orientação na interface). Sem segredos, `.env` ou dados reais no repositório.

## Limite
Skills não substituem revisão humana. Antes do piloto: suíte de RLS verde, `/security-review` e revisão dos riscos pelo usuário.
