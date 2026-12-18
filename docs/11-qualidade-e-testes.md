# 11 — Qualidade e testes

## Princípio
Só considerar pronto quando o fluxo funciona, os dados estão corretos e as permissões estão ativas. Beleza visual isolada não é evidência.

## Testes de gestor
Login/logout; criar OS; código automático; setor/local/prioridade; editar/cancelar; lista e filtros; consultar histórico e perfis.

## Testes de funcionário
Login/logout; consultar OS permitida; não abrir OS; iniciar/pausar/retomar; diagnóstico; foto; material; participantes; concluir diretamente; consultar próprio histórico.

## Autorização
- Funcionário não cria OS nem via API.
- Não altera papel nem setor por conta própria.
- Não acessa setor/OS sem permissão.
- Não cancela OS, salvo decisão posterior.
- Gestor consulta todas.
- Arquivos herdam permissão da OS.
- Conta desativada perde acesso.

## Integridade
- Código não duplica sob concorrência.
- Falha de upload não perde dados nem mostra sucesso falso.
- OS concluída/cancelada permanece no histórico.
- Participações históricas sobrevivem à desativação do usuário.
- Material/participante não referencia OS inexistente.

## PWA/dispositivos
Instalação Android e iOS quando suportada; modo standalone; câmera/galeria; teclado, safe areas, responsividade, perda/retorno da rede e atualização do Service Worker.

## Auditorias
- React Best Practices: aplicar regras compatíveis com Vite.
- Web Design Guidelines: interface e responsividade.
- Frontend Design: direção visual.
- Supabase + Postgres Best Practices: banco, Auth, RLS, Storage.
- PWA Development: após revisar origem e conteúdo.
- Vitest/Playwright: instalar/usar em fase apropriada.
- Claude Code `/code-review` e `/security-review` quando disponíveis, sem duplicar ferramentas sem motivo.

## Evidência por etapa
Listar arquivos alterados, testes e resultados, capturas/demonstrações quando aplicável, limitações, pendências, skills efetivamente consultadas e critérios atendidos/não atendidos.