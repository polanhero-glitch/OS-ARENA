# 04 — Fluxos e telas

## Navegação
- **Celular:** barra inferior fixa (máx. 4 itens). **Desktop (≥1024 px):** barra lateral com os mesmos itens.
- Gestor: **Início · OS · Nova OS · Mais** (Mais = Setores, Usuários, Categorias, Locais, Meu perfil, Sair).
- Funcionário: **Início · OS · Meu perfil** (Meu perfil tem **Sair** no celular).
- **Sair:** no desktop fica no rodapé da barra lateral; no celular, em **Mais** (gestor) e em **Meu perfil** (todos). O botão do perfil só aparece abaixo de 1024 px.
- Rotas: `/login`, `/esqueci-senha`, `/redefinir-senha`, `/` (início), `/os`, `/os/nova`, `/os/:code`, `/os/:code/editar`, `/perfil`, `/usuarios`, `/usuarios/:id`, `/setores`, `/categorias`, `/locais`. Rotas de gestor protegidas na interface e no banco.

## Telas
| Tela | Conteúdo | Ações |
|---|---|---|
| Login | e-mail, senha | Entrar; esqueci a senha |
| Início (gestor) | contadores Aberta/Em andamento/Pausada/Concluídas hoje; urgentes/altas não iniciadas | Nova OS; abrir lista filtrada |
| Início (funcionário) | OS ativas dos seus setores por prioridade; "minhas em andamento" no topo | Abrir OS |
| Lista de OS | cartões: código, título, setor, local, prioridade, status, idade | busca, filtros (chips), paginação "carregar mais" |
| Nova/Editar OS | título, descrição, categoria, setor, local + complemento, prioridade, exige segurança, fotos | Salvar; cancelar edição |
| Detalhe da OS | cabeçalho (código, status, prioridade, setor, local); seções: Descrição · Execução (diagnóstico, observações, serviço executado) · Segurança (se exigida) · Materiais · Fotos · Participantes · Linha do tempo | ação principal conforme status (abaixo); Editar/Cancelar/Reabrir (gestor) |
| Concluir | resumo do serviço (obrigatório), revisão de segurança e materiais | Confirmar conclusão |
| Perfil | nome, setores, totais por status, OS em que participou | filtro por período/status |
| Usuários (gestor) | lista com papel, setores, ativo | Criar, editar, desativar/reativar |
| Setores / Categorias / Locais (gestor) | lista simples | Criar, renomear, ativar/desativar |

## Ação principal por status
- Aberta → **Iniciar** · Em andamento → **Concluir** (secundária: Pausar) · Pausada → **Retomar** · Concluída/Cancelada → nenhuma (gestor: Reabrir se aprovado).
- Ação fixa no rodapé da tela no celular; confirmação curta para Concluir, Cancelar e Reabrir.

## Fluxos
1. **Criar:** gestor preenche → Salvar (botão travado) → servidor devolve código → detalhe da OS. Falha: formulário mantém dados.
2. **Executar:** funcionário abre OS Aberta → Iniciar (vira participante) → registra diagnóstico/fotos/materiais (salvamento por seção) → Pausar/Retomar → Concluir.
3. **Conflito:** se outro usuário mudou o status, a ação falha com "Esta OS foi atualizada por outra pessoa" e a tela recarrega.
4. **Fotos:** escolher câmera/galeria → compressão → upload com progresso → registro no banco → miniatura. Falha mostra "tentar novamente" sem perder demais dados.
5. **Offline:** faixa "Sem conexão — alterações não serão salvas"; botões de gravação desabilitados.

## Princípios de interface
Mobile-first; alvos de toque ≥44 px; contraste AA; formulários curtos por seção; sem modais aninhados; funcionário não vê ações de gestor. Direção visual fica para a etapa de interface (Frontend Design / Web Design Guidelines).
