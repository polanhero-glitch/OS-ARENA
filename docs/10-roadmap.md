# 10 — Roadmap

Cada etapa termina com evidências e aprovação explícita. Não avançar automaticamente.

## Etapa 0 — Plano e governança
**Estado:** concluída. Documentação e decisões iniciais consolidadas.

## Etapa 1 — Especificação técnica e arquitetura
**Estado:** concluída (documental, 17/12/2026).
- Validar React + TypeScript + Vite + PWA + Supabase.
- Definir telas, navegação, campos e regras de status.
- Fechar modelo relacional, constraints, geração do código de OS e RLS.
- Definir gestão de contas, setores, localização, categorias, prioridade e participantes.
- Especificar segurança operacional leve por OS.
- Definir testes, pastas e dependências.
**Entregas:** escopo técnico, requisitos/fluxos, arquitetura/dados, plano e decisões pendentes atualizados.
**Aceite:** documentação coerente e implementável; nenhuma tela/funcionalidade construída.

## Etapa 2 — Fundação e sistema visual
**Estado:** concluída em 17/12/2026; aguardando aprovação.
- Criar projeto Vite/React/TS, estrutura e padrões.
- Definir identidade visual, tokens e componentes.
- Construir protótipo navegável com dados fictícios.
- Ajustar mobile e desktop.
**Aceite:** fluxos principais demonstráveis; auditoria UI; sem backend real, salvo esqueleto aprovado.

## Etapa 3 — Banco, autenticação e permissões
- Configurar ambiente Supabase autorizado.
- Versionar migrações.
- Criar perfis, setores, vínculos e Auth.
- Implementar RLS e testes por papel/setor.
**Aceite:** login distinto; funcionário não cria OS nem eleva privilégios; acesso restrito; nenhuma chave privilegiada no frontend.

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