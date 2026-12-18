# Etapa 4 — Núcleo das ordens de serviço

**Repositório:** `polanhero-glitch/OS-ARENA`  
**Branch:** `main`  
**Estado:** prompt preparado; executar somente após autorização explícita do usuário.  
**Parada obrigatória:** concluir Etapa 4, atualizar documentação, fazer commit e parar. Não iniciar Etapa 5.

## 1. Preparação
1. Confirme repositório, remoto e branch; faça fetch e sincronize com `origin/main`. Não sobrescreva trabalho alheio.
2. Leia `CLAUDE.md`, `docs/16-estado-atual.md`, este prompt e `docs/15-economia-de-tokens.md`.
3. Leia seletivamente `docs/02-escopo-v1.md`, `docs/05-perfis-e-permissoes.md`, `docs/06-dados-e-modelo-conceitual.md`, `docs/07-arquitetura-tecnica.md`, `docs/08-seguranca-e-privacidade.md`, `docs/11-qualidade-e-testes.md` e `docs/13-decisoes-e-pendencias.md`.
4. Inspecione migrations, RLS, funções, Auth, Edge Function e telas já existentes. Reutilize a fundação da Etapa 3; não reconstrua autenticação.
5. Consulte skills pertinentes de Supabase/Postgres, segurança e frontend, lendo seus arquivos reais. Não carregue skills irrelevantes.
6. Confirme o estado do Supabase local. Não use projeto remoto.

Se a documentação e o banco divergirem, pare e registre a divergência antes de escolher uma solução que altere decisões aprovadas.

## 2. Objetivo
Conectar o núcleo administrativo das OS ao Supabase real: criar, listar, consultar, pesquisar/filtrar, editar campos administrativos e cancelar OS. O código da OS deve ser gerado exclusivamente no banco, de forma única sob concorrência.

## 3. Escopo incluído
- Migrations para entidades mínimas de OS e catálogos necessários, alinhadas ao modelo aprovado.
- Criação de OS somente por gestor ativo.
- Código `OS-AAAA-NNNN` gerado no banco, fuso `America/Sao_Paulo`, contador anual transacional e constraint UNIQUE.
- Campos administrativos: título, descrição, categoria, setor, local, prioridade e indicador de exigência de segurança operacional.
- Data/hora e autor preenchidos pelo servidor.
- Listagem geral do gestor e listagem do funcionário limitada ao setor dele, incluindo OS finais conforme política.
- Detalhe da OS com os campos pertinentes ao papel.
- Busca/filtros por código, status, setor, prioridade, categoria e período, respeitando as permissões do usuário.
- Edição administrativa pelo gestor em OS não final, com validação no banco.
- Cancelamento somente pelo gestor, com justificativa obrigatória; sem exclusão física.
- Eventos mínimos de criação, cancelamento e mudança de setor, com ator e data, de forma transacional e sem permitir alteração/exclusão pelo cliente.
- Integração das telas já existentes do protótipo com dados reais, removendo dados fictícios do fluxo de OS quando backend estiver configurado.
- Catálogos simples de categorias e locais se forem necessários para os campos da OS: gestor cria/edita/desativa; funcionários apenas consultam itens ativos. Use dados fictícios locais. Não invente nomes reais nem transforme propostas em decisões do usuário.
- Estados vazios, loading, erros e confirmação de ações destrutivas.

## 4. Fora do escopo — não implementar
- Iniciar, pausar, retomar ou concluir OS.
- Diagnóstico, observações de execução ou descrição do serviço executado.
- Fotos, Storage, materiais, participantes ou histórico individual.
- Segurança operacional detalhada/checklist final.
- Notificações, Realtime, offline, relatórios, equipamentos, preventiva, estoque, QR Code.
- Projeto Supabase remoto, hospedagem, domínio, SMTP, produção, piloto ou deploy.
- Dados reais, nomes/e-mails reais, credenciais ou senhas temporárias.
Esses itens pertencem à Etapa 5 ou posterior.

## 5. Regras de negócio e autorização
- Gestor ativo pode criar, consultar, editar e cancelar OS de qualquer setor.
- Funcionário ativo só consulta OS do seu único setor; não cria, edita campos administrativos, troca setor nem cancela.
- Perfil ausente/inativo não acessa OS, mesmo com JWT ainda válido.
- Não confiar em papel/setor enviado pelo frontend nem em `user_metadata`.
- Ocultar botões não é segurança: RLS, GRANTs, constraints, triggers/RPCs devem impor as regras.
- Nunca aceitar `code`, `created_by`, `created_at`, status inicial privilegiado ou ator operacional do cliente quando devem ser definidos pelo servidor.
- Não permitir DELETE de OS, eventos ou contadores.
- Atualizações devem validar campos permitidos e estado da OS no banco.
- Concorrência: gerar códigos sem duplicação em inserções simultâneas; reenvio/idempotência conforme modelo aprovado.
- Cancelamento exige justificativa não vazia, ator gestor e timestamp do servidor.
- Não implementar ainda as transições de execução da Etapa 5.

## 6. Banco e API
- Criar migrations novas; nunca reescrever migration já aplicada.
- Seguir o modelo em `docs/06-dados-e-modelo-conceitual.md` e a arquitetura em `docs/07-arquitetura-tecnica.md`.
- Aplicar RLS em todas as tabelas expostas e GRANTs mínimos.
- Funções `SECURITY DEFINER`, se inevitáveis, devem ficar em schema privado, `SET search_path = ''`, referências qualificadas, checagem explícita do ator e EXECUTE restrito.
- Evitar recursão de RLS e exposição de tabelas auxiliares de contador.
- Usar RPC para operações que exigem atomicidade/validação conjunta; não confiar em sequência de chamadas frontend.
- Se a modelagem exigir tabelas que só serão usadas na Etapa 5, não antecipar implementação sem justificativa.
- Avaliar geração de tipos Supabase para manter tipos do frontend alinhados ao banco, sem instalar dependências desnecessárias.

## 7. Interface
- Preservar o sistema visual e navegação aprovados na Etapa 2.
- Conectar as telas de lista, detalhe e formulário existentes; não redesenhar o app inteiro.
- Gestor vê ação de criar, editar e cancelar conforme estado.
- Funcionário vê somente OS do setor, sem controles administrativos.
- Exibir o código gerado pelo servidor após criação.
- Confirmar cancelamento e exigir justificativa.
- Não exibir dados fictícios misturados com dados reais do backend.
- Se Supabase local estiver indisponível, apresentar erro claro; não fazer fallback silencioso para dados de demonstração.

## 8. Testes obrigatórios
Use exclusivamente dados fictícios no Supabase local.
- pgTAP/RLS: gestor cria e consulta OS de todos os setores; funcionário lê somente setor próprio; funcionário não cria/edita/cancela; usuário inativo e anon sem acesso.
- Testar edição permitida pelo gestor e bloqueio de edição em OS final.
- Testar cancelamento com justificativa obrigatória; funcionário e gestor inativo não conseguem cancelar.
- Testar que cliente não consegue forjar código, autor, timestamp, setor não autorizado ou status.
- Testar que eventos são criados atomicamente e não podem ser alterados/excluídos pelo cliente.
- Teste concorrente de inserções (mínimo 50) confirmando códigos únicos e sequência anual correta.
- Testar virada de ano/fuso `America/Sao_Paulo` com relógio controlado ou estratégia determinística.
- Testar filtros e busca sem permitir vazamento de OS de outro setor.
- Typecheck, oxlint e build.
- Testes de interface/E2E dos fluxos de criação, listagem, detalhe, edição e cancelamento com usuários fictícios.
- Executar reset/migrations/testes em ambiente local limpo.
Não declarar teste aprovado se não foi executado. Registrar comandos e resultados reais.

## 9. Dependências e segurança
- Não instalar biblioteca sem necessidade demonstrada.
- Reavaliar os quatro alertas moderados de `npm audit`; não aplicar `--force` nem downgrade incompatível sem análise.
- Nunca commitar `.env`, chave secreta, `service_role`, senha, token ou dados reais.
- Verificar diff, arquivos staged, `.gitignore` e procurar segredos antes do commit.
- Não executar comandos contra projeto remoto nem fazer deploy.

## 10. Entrega e parada
Ao concluir:
1. Atualize `docs/16-estado-atual.md` com resumo, commit, testes e pendências.
2. Atualize `docs/10-roadmap.md` sem marcar a Etapa 4 como aprovada; a aprovação cabe ao usuário.
3. Atualize README somente se necessário.
4. Revise diff e status; confirme que nenhuma funcionalidade da Etapa 5 foi iniciada.
5. Faça commit na `main`, sem deploy, conforme governança.
6. Responda objetivamente com resultado, arquivos, testes, pendências e confirmação de parada.
7. **Pare para revisão/aprovação. Não iniciar Etapa 5.**
