# 05 — Perfis e permissões

"Do setor" = OS cujo `sector_id` está em `user_sectors` do usuário. Todo acesso exige `profiles.active = true`. Imposição no banco (RLS + triggers + RPC), detalhada em docs 06 e 08.

## Matriz

| Ação | Gestor | Funcionário |
|---|---|---|
| Abrir OS | Sim | Não |
| Editar dados administrativos / mudar setor (OS não final) | Sim | Não |
| Consultar OS | Todas | Do setor, inclusive finais **[P-03]** |
| Iniciar / pausar / retomar / concluir | **[P-04]** proposta: Sim | Sim, do setor |
| Diagnóstico, observações, serviço executado, segurança | Sim | Sim, do setor, OS em andamento/pausada |
| Fotos: enviar | Sim | Sim, do setor, OS não final |
| Fotos: remover | Qualquer | Somente as próprias, OS não final |
| Materiais | Sim | Sim, do setor, OS não final |
| Adicionar participante | Sim | Participante da OS **[P-05]** |
| Cancelar | Sim | Não |
| Reabrir concluída | **[P-11]** proposta: Sim | Não |
| Excluir OS | Ninguém | Ninguém |
| Setores, categorias, locais | Gerencia | Somente leitura (ativos) |
| Usuários e vínculos | Gerencia (via Edge Function) | Não |
| Perfil/histórico individual | Todos | Próprio; colegas **[P-03]** |
| Ver nome dos colegas | Sim | Sim (necessário para participantes) |

## Regras
- Papel e setor só mudam por gestor; usuário não edita `role`, `active` nem `user_sectors`.
- Gestor não desativa a si mesmo; sempre resta ≥1 gestor ativo (verificado na Edge Function e por trigger).
- Usuário desativado: Auth banido (sessões novas negadas) e RLS bloqueia imediatamente qualquer leitura/escrita com token ainda válido.
- Ocultar botão não é autorização: cada linha da matriz tem teste de RLS (doc 11).
