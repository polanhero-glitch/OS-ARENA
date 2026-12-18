# 03 — Requisitos funcionais

Os itens marcados “a definir” devem ser fechados na Etapa 1.

- **RF-01 Autenticação:** login individual, logout, recuperação/tratamento de sessão; sem cadastro público.
- **RF-02 Papéis:** gestor/funcionário; papel e privilégios vêm de fonte confiável no backend.
- **RF-03 Setores:** gestores cadastram, editam, ativam/desativam; funcionários são associados a setores; OS referencia um setor responsável.
- **RF-04 Criar OS:** somente gestor; ID interno e código legível únicos; autor/data/hora automáticos; salvar começa em Aberta; prevenir duplicidade por clique/requisição repetida.
- **RF-05 Consultar OS:** gestor consulta todas; funcionário consulta ordens conforme setor/permissões; filtros simples por código, status, setor, prioridade e período.
- **RF-06 Distribuir:** selecionar setor; não exigir técnico individual; mudança de setor restrita a gestor.
- **RF-07 Execução:** funcionário autorizado inicia, pausa, retoma, registra diagnóstico, observações, materiais e fotos; conclusão direta; registrar executor e horário; participantes conforme regra final.
- **RF-08 Conclusão:** descrição do que foi feito recomendada/possivelmente obrigatória; sem aprovação pós-conclusão; regra de reabertura a definir.
- **RF-09 Cancelamento:** gestor pode cancelar; justificativa recomendada; OS cancelada permanece no histórico.
- **RF-10 Histórico geral:** lista pesquisável e filtrável de OS.
- **RF-11 Perfil do funcionário:** apresentar dados básicos e histórico das OS de que participou; evitar ranking/avaliação não solicitada.
- **RF-12 Anexos:** upload seguro e vinculado à OS; validar formato/tamanho; permissões compatíveis com a ordem.
- **RF-13 Materiais:** descrição, unidade e quantidade dentro da OS, sem saldo, fornecedores ou baixa de estoque.
- **RF-14 Segurança operacional:** campos/checklist simples relacionados à atividade, com obrigatoriedade a definir.
- **RF-15 Responsividade/PWA:** instalação na tela inicial; interface em celular e desktop; detecção de falha de conexão.
- **RF-16 Integridade:** códigos únicos no banco, validação de entrada, controle concorrente e preservação do histórico.

## Regras transversais
- Exibir estados vazios, carregando, sucesso e erro.
- Não mostrar sucesso antes de confirmar persistência.
- Evitar duplo envio de formulário.
- Não permitir que o frontend seja a única barreira de autorização.
