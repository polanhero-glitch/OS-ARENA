# Estado atual — OS ARENA

**Atualizado:** 17/12/2026  
**Versão do plano:** 1.8  
**Etapa atual:** Etapa 2 aprovada; Etapa 3 documentada e liberada para iniciar em sessão nova.  
**Implementação:** protótipo frontend navegável com dados fictícios; backend ainda não iniciado.

## Etapa 2 — revisão e aprovação
Aprovada após revisão do commit `e230e21`.
- React 19 + TypeScript strict + Vite 8 + React Router 8 + vite-plugin-pwa.
- Protótipo navegável de gestor e funcionário, com fluxos de OS, perfis, históricos e cadastros.
- Dados fictícios em `sessionStorage`; sem backend nem autenticação real.
- Typecheck, oxlint, build e auditoria de interface relatados como aprovados.
- Sem teste em aparelho físico.
- Oxlint adotado como lint oficial; README e documentação alinhados.
- Quatro alertas moderados de `minimatch` transitivo de `workbox-build` seguem pendentes de reavaliação com saída completa do `npm audit`; sem downgrade automático.

## Etapa 3 — prompt preparado
- Prompt de execução: [`prompts/etapa-3-banco-auth-permissoes.md`](../prompts/etapa-3-banco-auth-permissoes.md).
- Criado no commit `32b6771730afe0573553b05c0387a8638db42208`.
- Escopo: Supabase local, migrations de setores/perfis, RLS/GRANTs, Auth mínimo, troca obrigatória de senha, bootstrap seguro e testes pgTAP.
- Não inclui OS, Storage, deploy, projeto remoto ou dados reais.
- A Edge Function administrativa deve ser implementada e testada somente se segura e viável localmente; o prompt determina registrar qualquer bloqueio sem improvisar.
- **Execução da Etapa 3 ainda não iniciada; nenhuma aprovação antecipada.**

## Riscos/pendências
- Reavaliar os alertas do `npm audit` sem downgrade automático.
- TanStack Query, react-hook-form e zod continuam adiados até necessidade demonstrada; `supabase-js` pode ser adicionado para Auth real nesta etapa.
- Nomes reais de setores, categorias, locais, prioridades, checklist final, dispositivos, hospedagem e SMTP continuam pendentes; usar dados fictícios.
- Repositório permanece público por decisão do usuário. Não inserir segredos, dados reais, fotos operacionais ou senhas temporárias.

## Próximo passo
Abrir uma sessão nova do Claude Code no repositório sincronizado e executar exclusivamente o prompt da Etapa 3. Ao terminar, parar para revisão; não iniciar a Etapa 4 sem aprovação explícita.

## Regras
Confirmar e sincronizar `polanhero-glitch/OS-ARENA` antes de trabalhar. Ler somente contexto necessário. Seguir `docs/15-economia-de-tokens.md`. Não avançar para a próxima etapa sem aprovação.
