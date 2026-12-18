# 02 — Escopo da V1

## Incluído

### Acesso e usuários
- Login individual; sem cadastro público.
- Dois papéis: `gestor` e `funcionario`.
- Gestores administram criação/convite e desativação de contas.
- Usuários podem ser associados a setores; regra de um ou vários setores será decidida na Etapa 1.

### Ordens de serviço
- Somente gestores criam OS.
- Código automático, legível e único (formato final a validar).
- Título, descrição, categoria, setor, local, prioridade.
- Data/hora e gestor de abertura preenchidos automaticamente.
- Status, edição e cancelamento conforme permissão.
- Fotos/anexos quando necessários.

### Execução
- Funcionários autorizados do setor consultam ordens do setor.
- Iniciar, pausar, retomar e concluir.
- Diagnóstico e observações.
- Descrição do serviço executado.
- Fotos do problema/execução.
- Materiais utilizados registrados dentro da OS (descrição, unidade e quantidade), sem estoque.
- Registro de participantes, especialmente quando houver trabalho em equipe.
- Conclusão direta pelo funcionário, sem validação obrigatória do gestor.

### Históricos
- Histórico geral de todas as OS, com filtros simples.
- Perfil individual por funcionário, com as OS em que participou/atuou.
- OS concluídas e canceladas permanecem consultáveis conforme permissões.
- Sem trilha complexa de cada clique ou alteração.

### Segurança operacional ligada à OS
A segurança operacional foi aceita para a V1, mas deve ser proporcional e simples. Especificar na Etapa 1 opções como riscos identificados, precauções adotadas e checklist curto quando aplicável. Referência a LOTO apenas quando apropriada. O app não substitui procedimentos, treinamentos, permissões ou normas internas. Campos obrigatórios e conteúdo final ainda dependem de definição.

## Status propostos
- `Aberta`: criada e aguardando início.
- `Em andamento`: execução iniciada.
- `Pausada`: trabalho interrompido temporariamente.
- `Concluída`: serviço encerrado pelo funcionário.
- `Cancelada`: ordem cancelada pelo gestor.
Transições e regras finais serão especificadas na Etapa 1. Não criar estado de aguardando validação.

## Fora da V1
- Funcionário abrir OS.
- Solicitação aberta por qualquer funcionário da arena.
- Fluxo de ocorrência sem OS, até decisão explícita.
- Atribuição individual obrigatória.
- Aprovação da conclusão pelo gestor.
- Auditoria detalhada de cada alteração.
- Gestão de equipamentos ou planos de manutenção.
- Preventiva automática.
- Estoque, almoxarifado, compra ou reserva de peças.
- QR Codes, mapa/planta, fornecedores, calendário avançado, dashboards avançados, IA e integrações.
- Offline completo e sincronização complexa.
- App nativo em loja.

## Regras de simplicidade
- Materiais usados são apenas registros na OS, não módulo de estoque.
- Local é simples na V1; hierarquia/mapa fica futuro.
- Não exigir campos sem valor operacional.
- Não introduzir módulo apenas porque existe no Infraspeak.

## Identificador
Formato sugerido: `OS-AAAA-NNNN`. Deve ser gerado no banco, com restrição única e seguro em concorrência; nunca depender de contador criado somente no navegador. Formato e reinício por ano serão definidos na Etapa 1.