# 10 — Roadmap

Cada etapa termina com evidências e aprovação explícita. Não avançar automaticamente.

## Etapa 0 — Plano e governança
**Estado:** concluída. Documentação e decisões iniciais consolidadas.

## Etapa 1 — Especificação técnica e arquitetura
**Estado:** concluída (documental, 17/12/2026).
- Validar React + TypeScript + Vite + PWA + Supabase.
- Definir telas, navegação, campos e regras de status.
- Fechar modelo relacional, constraints, geração de código de OS e RLS.
- Definir gestão de contas, setores, localização, categorias, prioridade e participantes.
- Especificar segurança operacional leve por OS.
- Definir testes, pastas e dependências.
**Aceite:** documentação coerente e implementável; nenhuma tela/funcionalidade construída.

## Etapa 2 — Fundação e sistema visual
**Estado:** **aprovada** em 17/12/2026.
- Criado projeto Vite/React/TS, estrutura e padrões.
- Definida identidade visual, tokens e componentes.
- Construído protótipo navegável com dados fictícios para gestor e funcionário.
- Ajustes responsivos e auditoria de interface relatados; sem teste em aparelho físico.
- Typecheck, oxlint e build relatados como aprovados.
**Limites:** sem backend, autenticação real, banco, dados persistentes no servidor ou deploy.
**Observação:** quatro alertas moderados de auditoria de dependências foram reportados em `workbox-build/minimatch`; devem ser reavaliados com saída completa do `npm audit` e correção segura antes do piloto. Não fazer downgrade de dependências sem análise.

## Etapa 3 — Banco, autenticação e permissões
**Estado:** liberada; prompt preparado; execução ainda não iniciada e aprovação ainda não concedida.
- Prompt: [`prompts/etapa-3-banco-auth-permissoes.md`](../prompts/etapa-3-banco-auth-permissoes.md).
- Preparar Supabase local/CLI/Docker; não criar projeto remoto nem fazer deploy.
- Versionar migrations para setores e perfis.
- Implementar Auth mínimo, sessão real e troca obrigatória de senha.
- Implementar RLS/GRANTs e testes pgTAP por papel/setor.
- Documentar bootstrap seguro do primeiro gestor; nenhuma rota pública de bootstrap.
- Reavaliar `npm audit` sem downgrade automático.
- Não implementar OS, Storage ou funcionalidades da Etapa 4.
**Aceite:** ambiente local reproduzível; funcionário não cria perfil privilegiado nem eleva permissões; usuário inativo perde acesso; testes RLS comprovam isolamento; nenhuma chave privilegiada no frontend/Git.
**Parada:** ao concluir, atualizar estado e parar para revisão/aprovação explícita do usuário.

## Etapa 4 — Núcleo das OS
- Criar OS por gestor e código único gerado no banco.
- Listas, detalhes, busca/filtros.
- Atribuir setor, prioridade e localização.
- Editar/cancelar conforme regras.
**Aceite:** criação concorrente sem código duplicado; regras de acesso comprovadas; histórico geral básico.

## Etapa 5 — Execução e históricos
- Iniciar/pausar/retomar/concluir.
- Diagnóstico e descrição da execução.
- Upload de fotos.
- Materiais usados por OS.
- Participantes e histórico individual.
- Segurança operacional simples aprovada.
**Aceite:** registros vinculados corretamente; conclusão direta; upload e permissões testados.

## Etapa 6 — PWA, qualidade e piloto
- Manifest, ícones e service worker.
- Testes em Android/iOS reais.
- Testes unitários e E2E pertinentes.
- Revisão de segurança, RLS e Storage.
- Piloto com os oito usuários e correções.
- Definir hospedagem e publicar somente com autorização.
**Aceite:** instalação comprovada, fluxos críticos aprovados, conectividade tratada, segurança revisada e equipe usando sem suporte constante.

## Backlog futuro — não incluído na V1

### Possível V2
- Funcionários comunicam ocorrência ao gestor sem criar OS.
- Notificações push.
- Offline parcial/completo, fila e resolução de conflitos.
- Cadastro de equipamentos e histórico por equipamento.
- QR Codes.
- Planos de manutenção preventiva.
- Controle de estoque independente.
- Relatórios e indicadores.
- Localização hierárquica/mapa.
- Manuais e documentos técnicos.

### Possível V3
- Fornecedores/terceirizados.
- Calendário e programação avançada.
- Aprovações especiais, somente se operação exigir.
- Integrações corporativas.
- Indicadores de falhas recorrentes/preditivos.
- IA quando houver caso de uso real.

Algumas funções podem virar outros aplicativos; não presumir que tudo deve entrar no OS ARENA. Backlog não equivale a aprovação.
