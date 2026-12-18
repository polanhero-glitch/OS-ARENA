# 02 — Escopo da V1

> Etapa 1 (17/12/2026): escopo fechado tecnicamente. Itens marcados **[P-nn]** dependem de resposta do usuário (ver `13-decisoes-e-pendencias.md`); a especificação já suporta as duas opções sem retrabalho estrutural.

## Incluído

### Acesso e usuários
- Login individual por e-mail e senha; sem cadastro público (signup desabilitado no Supabase Auth).
- Dois papéis: `gestor` e `funcionario`, gravados em `profiles.role` (não editável pelo usuário).
- Gestores criam, editam e desativam contas por uma Edge Function confiável (ver doc 07). Forma de criação **[P-16]**.
- Vínculo usuário–setor N:N (`user_sectors`); se a regra final for "um setor por funcionário", basta limitar na interface **[P-02]**.

### Ordens de serviço
- Somente gestores criam, editam dados administrativos, mudam setor e cancelam.
- Código `OS-AAAA-NNNN` gerado no banco, único, seguro em concorrência, reinicia a cada ano (fuso America/Sao_Paulo).
- Campos: título, descrição, categoria, setor, local, prioridade, "exige segurança operacional".
- Abertura (data/hora/gestor) preenchida pelo servidor.
- Até 10 fotos por OS (problema e execução).

### Execução
- Funcionários dos setores da OS iniciam, pausam, retomam e concluem.
- Diagnóstico, observações, descrição do serviço executado, materiais (descrição, unidade, quantidade) e fotos.
- Participantes: quem executa uma ação é registrado automaticamente; outros podem ser adicionados **[P-05]**.
- Conclusão direta pelo funcionário; sem validação do gestor.

### Históricos
- Histórico geral com filtros por código, status, setor, prioridade, categoria e período.
- Histórico individual = OS em que o usuário é participante.
- Eventos mínimos por OS (criada, iniciada, pausada, retomada, concluída, cancelada, reaberta, setor alterado). Não é auditoria de campos.
- Nenhuma OS é apagada; concluídas/canceladas permanecem consultáveis.

### Segurança operacional
Bloco simples na OS, ativado pelo gestor quando a atividade exigir: riscos identificados, precauções adotadas e checklist curto (EPI adequado; área sinalizada/isolada; energia bloqueada e sinalizada — LOTO — "sim/não se aplica"). Quando ativado, é obrigatório para concluir. O app não substitui procedimentos, treinamentos, permissões de trabalho ou normas internas. Conteúdo final **[P-09]**.

## Status e transições

| De → Para | Ação | Quem |
|---|---|---|
| Aberta → Em andamento | Iniciar | Funcionário do setor (gestor **[P-04]**) |
| Em andamento → Pausada | Pausar (motivo opcional) | Idem |
| Pausada → Em andamento | Retomar | Idem |
| Em andamento → Concluída | Concluir | Idem |
| Aberta/Em andamento/Pausada → Cancelada | Cancelar (justificativa obrigatória) | Gestor |
| Concluída → Em andamento | Reabrir (motivo obrigatório) | Gestor **[P-11]** |

Concluída e Cancelada são finais (exceto reabertura, se aprovada). Não existe "aguardando validação". Transições são impostas no banco.

## Fora da V1
- Funcionário abrir OS; solicitação por qualquer pessoa da arena; ocorrência sem OS.
- Atribuição individual obrigatória; aprovação da conclusão; auditoria detalhada.
- Equipamentos, planos de manutenção, preventiva automática, estoque/compras.
- QR Code, mapa/planta, fornecedores, calendário, dashboards avançados, IA, integrações.
- Notificações push, Realtime, offline completo e sincronização.
- App nativo em loja.

## Regras de simplicidade
- Materiais são registros da OS, sem saldo.
- Local = lista simples gerenciada pelo gestor + complemento em texto livre **[P-08]**.
- Categorias e setores são listas simples gerenciadas pelo gestor; prioridades são fixas.
- Não introduzir módulo apenas porque existe no Infraspeak.
