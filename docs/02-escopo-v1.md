# 02 — Escopo da V1

## Incluído

### Acesso e usuários
- Login individual por e-mail e senha; sem cadastro público.
- Dois papéis: `gestor` e `funcionario`, gravados em `profiles.role`, não editáveis pelo usuário.
- Gestores criam, editam e desativam contas pela Edge Function confiável `admin-users`.
- Cada funcionário pertence a **exatamente um setor**. A associação será `profiles.sector_id`; não usar relação N:N.
- Gestores podem ficar sem setor e, por seu papel, consultar e atuar em OS de qualquer setor.

### Ordens de serviço
- Somente gestores criam, editam dados administrativos, mudam setor e cancelam.
- Código `OS-AAAA-NNNN` gerado no banco, único e seguro sob concorrência; reinicia a cada ano no fuso `America/Sao_Paulo`.
- Campos: título, descrição, categoria, setor, local, prioridade e indicação de exigência de segurança operacional.
- Data/hora e gestor de abertura preenchidos pelo servidor.
- Até 10 fotos por OS; o limite deve ser garantido também no fluxo de reserva/Storage, não apenas na interface.

### Execução
- Funcionários do setor da OS iniciam, pausam, retomam e concluem.
- Gestores também podem executar OS de qualquer setor quando participarem do serviço.
- Diagnóstico, observações, descrição do serviço executado, materiais (descrição, unidade, quantidade) e fotos.
- Quem executa uma ação operacional é registrado automaticamente como participante.
- Gestor ou participante da OS pode adicionar outros funcionários ativos do setor responsável.
- Conclusão direta pelo funcionário autorizado ou gestor participante; sem validação posterior obrigatória.
- Descrição do serviço executado é obrigatória para concluir (mínimo 10 caracteres).

### Históricos e perfis
- Histórico geral de OS com filtros por código, status, setor, prioridade, categoria e período.
- Histórico individual mostra as OS em que o funcionário participou.
- Funcionário consulta seu próprio histórico; gestor consulta histórico de todos.
- Funcionários podem consultar apenas os nomes básicos de colegas ativos para seleção de participantes, não os perfis completos.
- Eventos mínimos por OS (criada, iniciada, pausada, retomada, concluída, cancelada, reaberta, setor alterado); sem auditoria detalhada de campos.
- Nenhuma OS é apagada; concluídas/canceladas permanecem consultáveis por gestores e pelo setor conforme as permissões.

### Segurança operacional
Bloco simples na OS, ativado pelo gestor quando a atividade exigir: riscos identificados, precauções adotadas e checklist curto (EPI adequado; área sinalizada/isolada; energia bloqueada e sinalizada — LOTO — respostas “sim” ou “não se aplica”). Quando ativado, é obrigatório para concluir. O app não substitui procedimentos, treinamentos, permissões de trabalho ou normas internas.

## Status e transições

| De → Para | Ação | Quem |
|---|---|---|
| Aberta → Em andamento | Iniciar | Funcionário do setor ou gestor |
| Em andamento → Pausada | Pausar (motivo opcional) | Funcionário do setor ou gestor |
| Pausada → Em andamento | Retomar | Funcionário do setor ou gestor |
| Em andamento → Concluída | Concluir | Funcionário do setor ou gestor |
| Aberta/Em andamento/Pausada → Cancelada | Cancelar (justificativa obrigatória) | Gestor |
| Concluída → Em andamento | Reabrir (motivo obrigatório) | Gestor |

Concluída e Cancelada são finais, exceto reabertura de OS concluída pelo gestor com justificativa. Não existe “aguardando validação”. Transições são impostas no banco.

## Fora da V1
- Funcionário abrir OS; solicitação por qualquer pessoa da arena; ocorrência sem OS.
- Atribuição individual obrigatória; aprovação da conclusão; auditoria detalhada.
- Equipamentos, planos de manutenção, preventiva automática, estoque/compras.
- QR Code, mapa/planta, fornecedores, calendário, dashboards avançados, IA, integrações.
- Notificações push, Realtime, offline completo e sincronização.
- App nativo em loja.

## Regras de simplicidade
- Materiais são registros da OS, sem saldo.
- Local = lista simples gerenciada pelo gestor + complemento em texto livre.
- Categorias e setores são listas simples gerenciadas pelo gestor; prioridades são fixas.
- Não introduzir módulo apenas porque existe no Infraspeak.
