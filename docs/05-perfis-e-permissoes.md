# 05 — Perfis e permissões

## Matriz inicial

| Ação | Gestor | Funcionário |
|---|---:|---:|
| Abrir OS | Sim | Não |
| Editar dados administrativos da OS | Sim | Não |
| Distribuir por setor | Sim | Não |
| Consultar todas as OS | Sim | Não, somente escopo autorizado |
| Iniciar/pausar/retomar execução | Conforme necessidade operacional a definir | Sim, no setor autorizado |
| Registrar diagnóstico/observações | Sim, se necessário | Sim |
| Anexar fotos | Sim, se necessário | Sim |
| Registrar materiais usados | Sim, se necessário | Sim |
| Registrar participantes | Regra a definir | Regra a definir |
| Concluir OS | Possível, a definir | Sim, diretamente |
| Cancelar OS | Sim | Não |
| Gerenciar setores e usuários | Sim | Não |
| Consultar histórico individual | Sim | Próprio perfil; visibilidade adicional a definir |

## Princípios
- Dois gestores; seis funcionários inicialmente.
- Não há cadastro público.
- A criação/desativação de usuários é controlada por gestores.
- Funcionário não pode elevar o próprio papel nem mudar setor por conta própria.
- O backend deve impor as regras via RLS/políticas e validação segura.
- Ocultar botão na interface não conta como autorização.
- Não assumir que todo funcionário pertence a somente um setor até o usuário confirmar.
- Definir como gestor pode executar OS e como registrar participantes na Etapa 1.
