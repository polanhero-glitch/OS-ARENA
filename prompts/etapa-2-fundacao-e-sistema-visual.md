# Etapa 2 — Fundação e sistema visual

## Repositório obrigatório
Trabalhe exclusivamente no GitHub **polanhero-glitch/OS-ARENA**:
https://github.com/polanhero-glitch/OS-ARENA

Confirme o repositório, branch `main` e sincronize o clone local antes de trabalhar. Se não conseguir acessar/sincronizar, pare. A versão remota atual é a fonte de verdade.

## Contexto mínimo
Leia `CLAUDE.md`, `docs/16-estado-atual.md`, `docs/10-roadmap.md`, `docs/02-escopo-v1.md`, `docs/04-fluxos-e-telas.md`, `docs/07-arquitetura-tecnica.md`, `docs/09-pwa-e-experiencia-mobile.md`, `docs/11-qualidade-e-testes.md` e `docs/15-economia-de-tokens.md`. Não leia os demais arquivos sem necessidade.

## Objetivo
Construir a fundação técnica do frontend e um protótipo visual navegável, mobile-first, para validar a experiência de gestores e funcionários.

## Skills
Use apenas as skills já instaladas e relevantes:
- `frontend-design`: direção visual e construção das telas.
- `web-design-guidelines`: auditoria das telas concluídas.
- `vercel-react-best-practices`: regras React compatíveis com Vite.
- `pwa-development`: configuração inicial do shell PWA.
Leia os SKILL.md reais. Não instale skills adicionais. Ignore regras exclusivas de Next.js.

## Escopo desta etapa
1. Criar a estrutura React + TypeScript + Vite conforme arquitetura aprovada.
2. Configurar roteamento e estrutura de componentes/features sem abstrações prematuras.
3. Criar identidade visual e design system básico consistente.
4. Construir telas navegáveis com dados inteiramente fictícios:
   - Login demonstrativo (sem autenticação real).
   - Área do gestor: início simples, lista geral, filtros, criação de OS, detalhe da OS e telas básicas de gestão de setores/usuários.
   - Área do funcionário: minhas OS do setor, detalhe, iniciar/pausar/retomar/concluir em modo demonstrativo, registro simulado de diagnóstico, fotos e materiais, perfil e histórico individual.
5. Permitir alternar entre os modos demonstrativos Gestor e Funcionário para revisar os dois fluxos. Deixar explícito que é um protótipo e que essa alternância não é controle de segurança real.
6. Preparar o shell PWA inicial (manifest, ícones próprios e configuração básica). Dados continuam simulados e não há modo offline de gravação.
7. Criar estados vazios, carregamento, sucesso e erro coerentes.
8. Garantir responsividade para celular e desktop.

## Regras de produto que devem aparecer no protótipo
- Somente gestor abre OS.
- OS é distribuída por setor, não por técnico individual.
- Cada funcionário pertence a um único setor.
- Gestor pode executar OS de qualquer setor quando participar.
- Funcionário vê OS de seu próprio setor.
- Conclusão direta, sem aprovação obrigatória.
- Descrição da execução obrigatória.
- Histórico geral e histórico individual.
- Módulos fora da V1 não devem aparecer como funcionalidades implementadas.

## Limites obrigatórios
- Não conectar Supabase remoto nem criar projeto pago.
- Não criar migrations, tabelas reais, Edge Functions ou políticas RLS nesta etapa.
- Não implementar autenticação real.
- Não incluir chaves, senhas ou dados reais.
- Não fazer deploy.
- Não criar funcionalidades de estoque, preventiva, equipamentos, QR Code, mapas, fornecedores ou IA.
- Não instalar dependências extras sem necessidade e justificativa.
- Não transformar o protótipo em arquitetura excessivamente complexa.

## Qualidade e aprovação
- Executar typecheck, lint (se configurado) e build.
- Corrigir erros encontrados.
- Fazer auditoria com Web Design Guidelines e corrigir problemas relevantes.
- Verificar visualmente os fluxos principais em viewport mobile e desktop, usando ferramenta de navegador disponível se existir.
- Não afirmar que foi testado em celular físico.
- Registrar limitações do protótipo.

## Encerramento
Atualizar o repositório com código e documentação estritamente necessária, atualizar `docs/16-estado-atual.md` e o roadmap. Responder de forma curta: resumo, arquivos principais, skills efetivamente usadas, verificações e resultados, limitações e pendências. Não iniciar a Etapa 3. Parar para revisão e aprovação do usuário.