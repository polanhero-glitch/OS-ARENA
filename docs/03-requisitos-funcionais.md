# 03 — Requisitos funcionais

Especificação da V1. Modelo em doc 06; permissões em doc 05.

- **RF-01 Autenticação:** login e-mail/senha; logout; sessão persistente; sem cadastro público. Conta esquecida/bloqueada será redefinida pelo gestor com nova senha temporária na V1 (sem depender de e-mail transacional).
- **RF-02 Papéis:** `profiles.role` ∈ {gestor, funcionario}; lido do banco nas políticas RLS, nunca de `user_metadata`.
- **RF-03 Setores:** gestor cria, renomeia, ativa/desativa. Cada funcionário pertence a exatamente um setor ativo, gravado em `profiles.sector_id`. Gestores podem ter `sector_id` nulo e atuam em qualquer setor.
- **RF-04 Criar OS:** somente gestor. Obrigatórios: título (3–120), setor ativo, prioridade, categoria. Opcionais: descrição (≤4000), local, complemento (≤200), exige segurança. Servidor gera `code`, `opened_by`, `opened_at`, status `aberta`. Cliente envia UUID para idempotência: reenvio não duplica.
- **RF-05 Consultar OS:** gestor vê todas; funcionário vê OS de seu único setor, inclusive concluídas/canceladas. Lista paginada (25), ordenada por prioridade e data; busca por código/título; filtros status, setor, prioridade, categoria e período.
- **RF-06 Distribuir/editar:** gestor altera dados administrativos e setor enquanto a OS não for final; mudança de setor gera evento.
- **RF-07 Execução:** funcionário do setor e gestor podem iniciar, pausar (motivo opcional ≤300), retomar e atualizar diagnóstico/observações, materiais e fotos nas condições permitidas. Quem executa ação operacional vira participante.
- **RF-08 Conclusão:** somente a partir de Em andamento. Exige descrição do serviço executado (≥10 caracteres). Se a OS exigir segurança, riscos, precauções e checklist respondido também são obrigatórios. Registra `completed_by`/`completed_at`. Sem aprovação posterior.
- **RF-09 Cancelamento:** gestor, de qualquer status não final, com justificativa (≥5). Permanece no histórico.
- **RF-10 Reabertura:** somente gestor pode reabrir Concluída → Em andamento, com motivo obrigatório. Mantém histórico e registra evento.
- **RF-11 Histórico geral:** lista de OS incluindo finais; detalhe mostra linha do tempo de eventos. Gestor vê tudo; funcionário vê somente seu setor.
- **RF-12 Perfil/histórico individual:** nome, setor e lista das OS em que participou. Funcionário vê apenas o próprio histórico; gestores podem consultar todos. Funcionários podem consultar apenas nome básico dos colegas para identificá-los como participantes, não dados completos do perfil.
- **RF-13 Participantes:** inclusão automática por ação operacional. Inclusão manual de funcionário ativo do setor da OS pode ser feita por gestor ou participante já registrado na OS. Remoção de inclusão manual por quem incluiu ou gestor, enquanto OS não final.
- **RF-14 Fotos:** JPEG/PNG/WebP (HEIC convertido no cliente quando suportado), compressão para ≤1600 px; máximo 5 MB por arquivo e 10 por OS; legenda opcional. Reserva do registro no banco antes do upload e política de Storage que exige reserva correspondente; contagem serializada por OS. Autor remove a própria foto enquanto OS não final; gestor sempre.
- **RF-15 Materiais:** descrição (≤120), unidade (un, m, kg, L, cx, rolo, outro), quantidade > 0 (até 3 casas). Edição enquanto não final.
- **RF-16 Segurança operacional:** bloco opcional ativado pelo gestor por OS; checklist EPI, área sinalizada/isolada e energia bloqueada/sinalizada, com “sim”/“não se aplica”; quando exigido, obrigatório para concluir.
- **RF-17 Usuários:** gestor cria conta (nome, e-mail, papel, setor), edita, desativa/reativa via Edge Function. Gera senha temporária e exige troca no primeiro acesso. Gestor pode redefinir senha gerando nova senha temporária. Não é possível desativar a si mesmo nem remover o último gestor ativo.
- **RF-18 PWA:** instalável (Android/desktop; iOS por “Adicionar à Tela de Início”); aviso de offline e aviso de nova versão disponível. Dados dependem da rede.
- **RF-19 Integridade:** transições e regras no banco; controle de concorrência por versão. O incremento de versão ocorre em um único lugar (trigger), nunca duplicado na RPC.

## Regras transversais
- Estados vazio, carregando, sucesso e erro em todas as telas.
- Sucesso só após confirmação do servidor; botão desabilitado durante envio.
- Mensagens de erro em português, sem detalhes técnicos.
- Datas exibidas em `America/Sao_Paulo`; armazenadas em `timestamptz`.
