# 11 — Qualidade e testes

## Princípio
Pronto = fluxo funciona, dados corretos e permissões ativas, com evidência. Beleza isolada não é evidência.

## Camadas
| Camada | Ferramenta | Escopo |
|---|---|---|
| Banco/RLS | pgTAP via `supabase test db` (Supabase local) | políticas, triggers, RPCs, geração de código |
| Unidade | Vitest + Testing Library (**não instalados**; adotar só se surgir lógica pura que justifique) | schemas zod, formatação, componentes com lógica |
| E2E | Playwright (`npm run test:e2e`, Chrome instalado) contra Supabase local + usuários fictícios criados no teste | fluxos principais, offline, PWA, responsividade |
| Estático | TypeScript + **oxlint** | `npm run typecheck` e `npm run lint` em todo commit |
| PWA | Lighthouse + checklist manual | antes do piloto |

Oxlint foi adotado na Etapa 2 no lugar de ESLint por ser leve e já estar configurado no projeto. Não manter ESLint como requisito paralelo sem necessidade demonstrada. Reavaliar apenas se uma regra/plugin necessário não estiver coberto.

## RLS e regras (pgTAP) — obrigatórios
Usuários de teste: gestor A, funcionário B (setor 1), funcionário C (setor 2), funcionário D inativo.
- B não insere OS; não altera título/setor/prioridade; não cancela; não reabre.
- B não lê OS, fotos, materiais, participantes ou eventos do setor 2.
- B não altera `profiles.role`, `active` nem setor.
- D não lê nem escreve nada.
- `anon` não lê nenhuma tabela.
- Transições inválidas falham (ex.: aberta→concluída; pausada→concluída; ação em OS final).
- Concluir sem `execution_summary` falha (checklist de segurança fora da V1, D-017).
- RPC com `version` antiga retorna conflito.
- Nenhum DELETE em work_orders/events/participants.
- Storage: B não baixa nem envia em pasta de OS do setor 2; arquivo > 5 MB ou MIME inválido rejeitado.

## Integridade
- 50 inserções concorrentes geram códigos únicos e sequenciais; virada de ano reinicia em 0001.
- Reenvio do mesmo UUID não duplica OS.
- Falha de upload não deixa registro órfão nem sucesso falso.
- Participações e OS sobrevivem à desativação do usuário.

## E2E (Playwright)
Implementado na Etapa 6 em `e2e/` (`playwright.config.ts`, `scripts/e2e.mjs`). Requer `npx supabase start`; o script lê `supabase status`, faz build (pule com `npm run test:e2e -- --no-build`), sobe `vite preview` em 4173 e cria usuários fictícios via API admin local. Cobertos hoje: itens 1, 3 e 5, início/conclusão/reabertura do item 2, troca obrigatória de senha, bloqueio de telas de gestor, falha de API, manifest/SW/cache/atualização, recuperação de arquivo de tela indisponível após nova versão (`e2e/chunk-reload.spec.ts`) larguras 360–1280 e saída (Sair) de gestor e funcionário em tela estreita, de tablet e larga (`e2e/logout.spec.ts`). Pausa, materiais, fotos, cancelamento e desativação seguem cobertos por pgTAP/Storage HTTP.
1. Gestor cria OS → código exibido → aparece na lista do setor.
2. Funcionário inicia, pausa, retoma, registra diagnóstico, material e foto, conclui → OS no histórico geral e no perfil.
3. Funcionário de outro setor não vê a OS.
4. Gestor cancela com justificativa; funcionário não vê botão nem consegue via API.
5. Offline: faixa exibida e gravação bloqueada.
6. Gestor desativa usuário → sessão do usuário perde acesso.

## PWA/dispositivos (manual)
Instalação Android/Chrome e iOS/Safari; standalone; câmera/galeria; teclado e safe areas; perda/retorno de rede; aviso de nova versão. Aparelhos reais **[P-13]**.

## Auditorias por etapa
- Supabase + Postgres Best Practices: cada migration (advisors).
- React Best Practices: regras compatíveis com Vite (sem regras de servidor/Next).
- PWA Development: manifest, SW e checklist pré-lançamento.
- Frontend Design / Web Design Guidelines: etapa de interface.
- `/code-review` e `/security-review` antes do piloto — executados na revisão final da Etapa 6 (18/12/2026); resultado em `docs/16-estado-atual.md`.

## Evidência por etapa
Arquivos alterados, testes e resultados, capturas quando aplicável, limitações, pendências, skills consultadas, critérios atendidos/não atendidos.
