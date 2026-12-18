# 03 — Requisitos funcionais

Especificados na Etapa 1. **[P-nn]** = pendência do usuário (doc 13). Modelo em doc 06; permissões em doc 05.

- **RF-01 Autenticação:** login e-mail/senha; logout; "esqueci a senha" por e-mail; sessão persistente no dispositivo; usuário inativo é bloqueado (Auth ban + RLS). Sem cadastro público.
- **RF-02 Papéis:** `profiles.role` ∈ {gestor, funcionario}; lido do banco nas políticas RLS, nunca de `user_metadata`.
- **RF-03 Setores:** gestor cria, renomeia, ativa/desativa (sem exclusão se houver OS). Gestor vincula funcionários a 1..N setores **[P-02]**. Setor inativo não aparece para novas OS.
- **RF-04 Criar OS:** somente gestor. Obrigatórios: título (3–120), setor ativo, prioridade (padrão `normal`), categoria. Opcionais: descrição (≤4000), local, complemento de local (≤200), exige segurança. Servidor gera `code`, `opened_by`, `opened_at`, status `aberta`. O cliente envia `id` UUID gerado no envio: reenvio do mesmo formulário não duplica.
- **RF-05 Consultar OS:** gestor vê todas; funcionário vê OS dos seus setores, inclusive concluídas/canceladas **[P-03]**. Lista paginada (25), ordenada por prioridade e data; busca por código/título; filtros status, setor, prioridade, categoria, período.
- **RF-06 Distribuir/editar:** gestor altera dados administrativos e setor enquanto a OS não for final; mudança de setor gera evento.
- **RF-07 Execução:** iniciar, pausar (motivo opcional ≤300), retomar; editar diagnóstico, observações, materiais e fotos enquanto em andamento/pausada. Quem executa a ação vira participante.
- **RF-08 Conclusão:** a partir de Em andamento. Exige descrição do serviço executado (≥10 caracteres) **[P-10]** e, se a OS exigir segurança, riscos, precauções e checklist respondido. Registra `completed_by`/`completed_at`. Sem aprovação posterior.
- **RF-09 Cancelamento:** gestor, de qualquer status não final, com justificativa (≥5). Permanece no histórico.
- **RF-10 Reabertura:** gestor, Concluída → Em andamento, com motivo **[P-11]**. Mantém dados e evento.
- **RF-11 Histórico geral:** lista do RF-05 incluindo finais; detalhe mostra linha do tempo de eventos.
- **RF-12 Perfil/histórico individual:** nome, setores, total de OS por status e lista das OS em que participou. Sem ranking ou avaliação. Funcionário vê o próprio; perfis de colegas **[P-03]**.
- **RF-13 Participantes:** inclusão automática por ação; inclusão manual de colega ativo de setor da OS por participante ou gestor **[P-05]**; remoção só de inclusões manuais, por quem incluiu ou gestor, enquanto não final.
- **RF-14 Fotos:** JPEG/PNG/WebP (HEIC convertido no cliente quando o navegador entregar), compressão no cliente para ≤1600 px; limite 5 MB por arquivo, 10 por OS; legenda opcional. Autor remove a própria foto enquanto a OS não for final; gestor sempre.
- **RF-15 Materiais:** descrição (≤120), unidade (lista: un, m, kg, L, cx, rolo, outro), quantidade > 0 (até 3 casas). Edição enquanto não final.
- **RF-16 Segurança operacional:** ver doc 02; checklist com respostas `sim`/`nao_se_aplica` **[P-09]**.
- **RF-17 Usuários:** gestor cria conta (nome, e-mail, papel, setores), edita, desativa/reativa **[P-16]**. Não é possível desativar a si mesmo nem remover o último gestor ativo.
- **RF-18 PWA:** instalável (Android/desktop; iOS via "Adicionar à Tela de Início"); aviso de offline; aviso de nova versão disponível.
- **RF-19 Integridade:** transições e regras no banco; controle de concorrência (ação sobre estado desatualizado retorna erro e a tela recarrega).

## Regras transversais
- Estados vazio, carregando, sucesso e erro em todas as telas.
- Sucesso só após confirmação do servidor; botão desabilitado durante envio.
- Mensagens de erro em português, sem detalhes técnicos.
- Datas exibidas em America/Sao_Paulo; armazenadas em `timestamptz`.
