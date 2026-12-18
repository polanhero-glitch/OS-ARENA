# 06 — Dados e modelo conceitual

Modelo conceitual inicial; a modelagem relacional final, constraints, índices e políticas RLS serão definidos na Etapa 1.

## Entidades candidatas
- **profiles:** vínculo com Auth, nome de exibição, papel, ativo/inativo.
- **sectors:** nome, descrição opcional e estado ativo.
- **user_sectors:** associação entre funcionário e um ou mais setores, se múltiplos forem permitidos.
- **work_orders:** UUID, código visível, título, descrição, categoria, setor, local, prioridade, status, criado por, datas de abertura/início/conclusão/cancelamento, diagnóstico e descrição da execução.
- **work_order_attachments:** caminho do arquivo no Storage, OS, autor, tipo e data.
- **work_order_materials:** OS, descrição do material, unidade, quantidade; sem estoque.
- **work_order_participants:** OS, usuário, papel na execução e datas, se necessário para histórico individual.
- **work_order_events (opcional):** somente registros operacionais mínimos, se necessários para preservar início/conclusão/pausas; não virar trilha detalhada de auditoria.

## Relações
- Um gestor abre muitas OS.
- Uma OS pertence a um setor.
- Uma OS pode ter muitos anexos e materiais.
- Uma OS pode ter vários participantes.
- Um usuário pode pertencer a um ou mais setores, conforme decisão.
- Histórico individual deriva de participações/execução, não de histórico de cada clique.

## Regras de integridade
- Código visível com UNIQUE e geração transacional no banco.
- FKs para autor, setor, anexos, materiais e participantes.
- Quantidade positiva nos materiais.
- Timestamps gerados no servidor sempre que possível.
- Desativar usuário não deve apagar registros históricos.
- Não apagar OS concluída/cancelada por exclusão simples; usar estados e retenção planejada.
- Índices conforme filtros reais e políticas RLS.

## A definir na Etapa 1
Formato/geração do código, granularidade de eventos, campos obrigatórios, cardinalidades e políticas por papel/setor.