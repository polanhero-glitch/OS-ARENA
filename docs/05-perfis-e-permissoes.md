# 05 — Perfis e permissões

“Do setor” = OS cujo `sector_id` corresponde ao único `profiles.sector_id` do funcionário. Todo acesso exige `profiles.active = true`. Gestores ativos podem consultar e executar OS de qualquer setor. Imposição no banco (RLS + triggers + RPC).

## Matriz

| Ação | Gestor | Funcionário |
|---|---|---|
| Abrir OS | Sim | Não |
| Editar dados administrativos / mudar setor (OS não final) | Sim | Não |
| Consultar OS | Todas | Do próprio setor, inclusive finais |
| Iniciar / pausar / retomar / concluir | Sim, em qualquer setor, quando participar | Sim, do próprio setor |
| Diagnóstico, observações e serviço executado | Sim | Sim, do setor, OS em andamento/pausada |
| Fotos: enviar | Sim | Sim, do setor, OS não final |
| Fotos: remover | Qualquer | Somente as próprias, OS não final |
| Materiais | Sim | Sim, do setor, OS não final |
| Adicionar participante | Sim | Participante já registrado na OS |
| Cancelar | Sim | Não |
| Reabrir concluída | Sim, com motivo | Não |
| Excluir OS | Ninguém | Ninguém |
| Setores, categorias e locais | Gerencia | Somente leitura (ativos) |
| Usuários e setor do funcionário | Gerencia (via Edge Function) | Não |
| Histórico individual | Todos | Próprio |
| Consultar nome básico de colega ativo | Sim | Sim, somente para seleção/identificação de participantes |
| Consultar perfil completo de colega | Sim | Não |

## Regras
- Cada funcionário possui exatamente um setor. O banco deve impedir associação a dois setores; não basta limitar a interface.
- Recomenda-se substituir a antiga relação N:N `user_sectors` por `profiles.sector_id` (FK). Para funcionário, setor é obrigatório; para gestor, pode ser nulo.
- Papel, setor e ativo só mudam por gestor via fluxo administrativo confiável; usuário não edita `role`, `active` nem `sector_id`.
- Para seleção de participantes, não liberar SELECT amplo em `profiles`: expor apenas identificador e nome básico de colegas ativos e elegíveis, por RPC segura/projeção mínima.
- Gestor não desativa a si mesmo; sempre resta ≥1 gestor ativo.
- Usuário desativado: Auth banido e RLS bloqueia imediatamente leitura/escrita mesmo com token ainda válido.
- Ocultar botão não é autorização: cada linha da matriz tem teste RLS.
