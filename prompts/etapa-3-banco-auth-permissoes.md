# Etapa 3 — Banco, autenticação e permissões

**Repositório:** `polanhero-glitch/OS-ARENA`  
**Branch:** `main`  
**Estado:** instrução de execução; ainda não iniciada.  
**Limite:** concluir esta etapa e parar para revisão. Não iniciar a Etapa 4.

## 1. Antes de agir

1. Confirme que o repositório é exatamente `polanhero-glitch/OS-ARENA`.
2. Se houver clone local, confira `git remote -v`, faça fetch e sincronize com `origin/main`. Não trabalhe sobre cópia antiga nem sobrescreva mudanças alheias.
3. Leia `CLAUDE.md`, `docs/16-estado-atual.md` e este arquivo.
4. Leia somente o necessário destes documentos: `docs/02-escopo-v1.md`, `docs/05-perfis-e-permissoes.md`, `docs/06-dados-e-modelo-conceitual.md`, `docs/07-arquitetura-tecnica.md`, `docs/08-seguranca-e-privacidade.md`, `docs/11-qualidade-e-testes.md`, `docs/13-decisoes-e-pendencias.md` e `docs/15-economia-de-tokens.md`.
5. Inspecione a estrutura, scripts, dependências e telas de autenticação existentes antes de editar. O protótipo da Etapa 2 usa dados demonstrativos; não confunda o seletor “Ver como” com autenticação ou autorização real.
6. Consulte e leia o conteúdo real das Agent Skills pertinentes a Supabase/Postgres e segurança. Não carregue skills sem relação com esta etapa. Se uma skill exigir acesso remoto, conta ou serviço pago, não autorize nem configure sem aprovação.

Se o GitHub não puder ser acessado/sincronizado, pare e informe o bloqueio. Não recrie o projeto.

## 2. Objetivo e escopo

Implementar a fundação local de backend da OS ARENA: Supabase local, migrations versionadas, setores e perfis, autenticação real mínima, autorização RLS e testes automatizados que comprovem o isolamento entre papéis e setores.

A entrega deve deixar a base pronta para a futura Etapa 4, mas **não implementar ordens de serviço**.

### Incluído

- Supabase CLI e configuração local compatível com o projeto.
- Migrations SQL versionadas e reversíveis apenas por novas migrations corretivas (não reescrever migrations já aplicadas).
- Tabelas `sectors` e `profiles`, enum/tipo `app_role` se necessário, constraints, índices e timestamps.
- Relação 1:1 de `profiles.id` com `auth.users.id`.
- Perfil de funcionário com exatamente um `sector_id`; perfil de gestor pode ter `sector_id` nulo.
- RLS, GRANTs explícitos, funções auxiliares privadas estritamente necessárias e testes pgTAP.
- Integração mínima do frontend com Supabase Auth: login, restauração de sessão, logout, estado de carregamento/erro e bloqueio de acesso quando usuário está inativo ou sem perfil válido.
- Fluxo de troca obrigatória de senha no primeiro acesso, com `must_change_password` controlado no banco e atualizado após troca bem-sucedida.
- Edge Function `admin-users` para operações administrativas mínimas definidas em `docs/07-arquitetura-tecnica.md`, somente se puder ser implementada e testada com segurança no ambiente local. Ela deve validar JWT e confirmar gestor ativo no banco antes de qualquer operação.
- Procedimento documentado e seguro para bootstrap manual do primeiro gestor.
- Seeds exclusivamente fictícios para desenvolvimento/testes.
- Atualização curta do estado e do roadmap, com evidências.

### Fora do escopo

- Qualquer tabela, tela, RPC, fluxo ou regra de negócio de OS; isso pertence à Etapa 4 ou posterior.
- Storage, fotos, materiais, participantes, eventos, código de OS, transições e histórico de OS.
- Cadastro público, signup aberto, login anônimo, SMTP, recuperação por e-mail ou notificações.
- Deploy, hospedagem, domínio, projeto Supabase remoto, produção, piloto ou serviços pagos.
- Inserir nomes, e-mails, senhas ou outros dados reais dos oito usuários.
- Alterar a visibilidade pública do repositório.
- Refatoração visual ampla ou reconstrução do protótipo.
- Começar a Etapa 4, mesmo que a fundação pareça pronta.

## 3. Ambiente local e segredos

- Use Supabase local com Docker e Supabase CLI. Verifique versões e compatibilidade antes de alterar configuração.
- Não crie nem conecte projeto remoto. Não rode `supabase link`, `db push` remoto, deploy de Edge Function ou qualquer comando contra produção.
- Se Docker ou CLI não estiverem disponíveis, faça apenas o trabalho documental/configuração que seja seguro, registre o bloqueio e **não alegue que migrations/testes foram executados**.
- Mantenha credenciais locais em `.env.local` ou arquivo equivalente ignorado pelo Git. Atualize `.gitignore` se necessário.
- `.env.example` pode conter somente nomes de variáveis e valores vazios/placeholder claramente fictícios.
- Nunca grave chave `service_role`, chave secreta, senha temporária real, JWT real ou token no Git, logs, screenshots ou saída final.
- O frontend usa somente a chave publicável. Chaves secretas ficam exclusivamente no ambiente da Edge Function.
- Antes de encerrar, verifique `git status` e procure possíveis segredos nos arquivos staged/alterados.

## 4. Banco, perfis e setores

Implemente o menor modelo necessário nesta etapa, alinhado aos documentos de arquitetura:

### `sectors`
- UUID PK, nome obrigatório e único, ativo booleano, timestamps.
- Restrições de tamanho/normalização coerentes com o modelo documentado.

### `profiles`
- `id` UUID PK/FK para `auth.users(id)`.
- `full_name` obrigatório, com limite documentado.
- `role` com valores `gestor` e `funcionario`.
- `sector_id` FK para `sectors(id)`.
- `active` booleano.
- `must_change_password` booleano, inicialmente verdadeiro no provisionamento administrativo.
- Timestamps.

Regras obrigatórias:
- Funcionário ativo deve ter exatamente um setor ativo; gestor pode não ter setor.
- Não criar tabela N:N de setores.
- Usuário comum não pode inserir seu próprio perfil privilegiado nem alterar `role`, `active` ou `sector_id`.
- Não confiar em `user_metadata` ou metadados editáveis do Auth para autorização.
- Não permitir que usuário inativo mantenha acesso por possuir JWT ainda válido.
- Não apagar setores/perfis de modo que comprometa integridade; prefira desativação.
- Defina cuidadosamente como o perfil é criado após a criação Auth. O cliente não pode escolher papel, atividade ou setor. O caminho administrativo deve ocorrer no servidor/ambiente confiável.
- Não criar trigger genérico que conceda papel padrão privilegiado. Se houver trigger de criação de perfil, deve ser seguro, mínimo e testado.

## 5. RLS e exposição mínima

Ative RLS em todas as tabelas expostas pela Data API.

- Revogue privilégios amplos e conceda explicitamente somente operações necessárias a `authenticated`.
- `anon` não pode ler nem escrever tabelas, executar RPC privilegiada ou consultar perfis.
- Usuário autenticado lê somente o próprio perfil.
- Gestor ativo pode consultar perfis para administração, conforme necessidade documentada.
- Funcionário não pode consultar perfis completos de colegas. A projeção mínima de ID/nome para seleção de participantes será implementada na etapa em que participantes existirem; não antecipar tabela/RPC de OS agora.
- Funcionário não lê setores inativos. Usuários autenticados ativos podem consultar apenas os campos de setor necessários à interface.
- Perfil ausente, inativo ou inválido significa acesso negado.
- UPDATE exige políticas coerentes de `USING` e `WITH CHECK`; lembre que UPDATE também depende de SELECT.
- Não dependa de ocultar botões ou rotas no React para segurança.

Funções auxiliares:
- Coloque funções privilegiadas em schema não exposto (por exemplo `private`).
- Para funções `SECURITY DEFINER`, use `SET search_path = ''`, referências totalmente qualificadas, menor privilégio, verificação explícita do ator e `EXECUTE` revogado de `PUBLIC`/`anon`; conceda apenas quando necessário.
- Evite recursão de RLS ao consultar `profiles). Prefira helpers privados mínimos e cuidadosamente testados.
- Não conceda acesso geral ao schema privado.
- Não crie custom access token hook; mudanças de papel/setor/atividade devem valer imediatamente por consulta ao banco.

## 6. Auth e frontend mínimo

Integre o protótipo existente sem refazer a interface inteira:

- Instale `@supabase/supabase-js` somente se necessário para autenticação real; esta é justificativa concreta, não instalação preventiva.
- Não instale TanStack Query, react-hook-form ou zod nesta etapa sem necessidade demonstrada.
- Configuração por variáveis Vite públicas somente para URL e chave publicável do Supabase local.
- Login por e-mail/senha, persistência/restauração de sessão e logout.
- Ao iniciar sessão, carregar perfil confiável do banco. Perfil inexistente, inativo ou sem setor válido para funcionário não pode entrar na área interna.
- Usuário com `must_change_password = true` só pode acessar a tela/fluxo de troca de senha; não pode navegar pelo restante do app antes da troca.
- Após troca de senha confirmada pelo Auth, atualizar `must_change_password = false` por operação autorizada e verificar o resultado.
- Remover/desativar o mecanismo demonstrativo “Ver como” como forma de autenticação. Não deixar rota de demonstração acessível em build normal.
- Não implementar ainda leitura/gravação de OS. A UI pode exibir estado vazio ou mensagem de backend ainda não implementado.
- Tratar loading, sessão expirada, credenciais inválidas, perfil ausente/inativo e erro de conexão sem expor detalhes sensíveis.
- Se variáveis locais não estiverem configuradas, mostrar orientação de desenvolvimento clara; não embutir valores secretos ou inventados.

## 7. Edge Function e primeiro gestor

A arquitetura prevê `supabase/functions/admin-users`. Implementar operações administrativas mínimas para criar, atualizar setor/role quando autorizado, desativar e reativar contas, além de emitir nova senha temporária quando necessário, conforme os documentos.

Requisitos:
- Validar JWT do chamador e confirmar no banco que é gestor ativo. Não confiar em claims de papel fornecidas pelo cliente.
- Usar chave secreta somente no ambiente da função. Nunca retornar a chave nem registrar senhas/tokens.
- Gerar senha temporária no servidor com entropia adequada; retornar a senha uma única vez ao gestor autorizado, sem persistir em logs.
- Criar/atualizar Auth e `profiles` de forma consistente; tratar falha parcial e rollback/compensação.
- Bloquear auto-desativação do gestor e impedir que a operação deixe o sistema sem pelo menos um gestor ativo.
- Validar setor ativo para funcionário e exigir setor; permitir gestor sem setor.
- Desativação deve bloquear imediatamente o acesso por RLS, mesmo com JWT antigo; banimento no Auth é medida adicional, não substitui RLS.
- CORS restrito ao necessário para desenvolvimento local; não abrir endpoint público de bootstrap.
- Se uma operação não puder ser testada localmente ou houver dúvida de segurança, não improvisar: documente o bloqueio e deixe-a fora da entrega, sem afirmar que está concluída.

Bootstrap do primeiro gestor:
- Não implementar endpoint público, rota frontend ou função Edge de bootstrap.
- Documentar um procedimento único para o responsável criar a primeira conta Auth e seu profile gestor usando Dashboard local/CLI/script local protegido, com segredo em variável de ambiente e sem commitar o script com credenciais.
- O procedimento deve explicar como evitar perfil órfão/inconsistente e como conferir a criação.
- Depois do bootstrap, o primeiro gestor cria o segundo pelo fluxo administrativo.
- Não execute bootstrap com dados reais nem crie usuários reais.

## 8. Testes obrigatórios

Use Supabase local e pgTAP via `supabase test db`. Fixtures exclusivamente fictícias:

- Gestor A ativo.
- Funcionário B ativo no setor 1.
- Funcionário C ativo no setor 2.
- Funcionário D inativo.
- Usuário anônimo.

Prove com testes positivos e negativos:
1. Gestor ativo lê perfis e setores conforme a política.
2. B lê o próprio perfil, mas não o perfil completo de C ou A.
3. B e C não conseguem ler ou modificar dados administrativos de outro funcionário.
4. B não consegue alterar `role`, `active` ou `sector_id), nem por UPDATE direto nem por RPC.
5. Usuário inativo D não lê nem escreve, mesmo simulando JWT ainda válido.
6. `anon` não lê nem escreve tabelas e não executa funções privilegiadas.
7. Funcionário sem setor, com setor inativo ou com setor inexistente não é provisionado/ativado.
8. Não é possível criar perfil duplicado para o mesmo Auth user.
9. Funcionário não pode atribuir a si mesmo papel de gestor.
10. Funções privilegiadas não são executáveis por PUBLIC/anon.
11. Gestor não pode desativar a própria conta nem remover o último gestor ativo.
12. Testes da Edge Function cobrem chamador sem JWT, funcionário, gestor ativo, gestor inativo e falhas de provisionamento, se a função for implementada.

Também:
- Typecheck, oxlint e build do frontend.
- Testes unitários/componentes existentes que forem afetados.
- Verificar migrations do zero: reset/start local e aplicação integral.
- Testar login, restauração de sessão, logout e troca obrigatória de senha com usuários fictícios locais.
- Revisar políticas/grants com consultas SQL e saída real dos testes.

Não afirme que testes passaram se não foram executados. Registre comandos, resultado e limitações. Não substitua testes RLS por testes apenas de interface.

## 9. Dependências e auditoria

- Reutilize dependências já instaladas.
- Adicione somente o necessário para esta etapa.
- Reavalie os quatro alertas moderados reportados anteriormente em `npm audit`, relacionados a `minimatch` transitivo de `workbox-build`. Guarde a saída completa no relatório de trabalho ou resuma o diagnóstico no estado, sem despejar logs enormes.
- Não faça downgrade de `workbox-build` nem atualização ampla automática. Investigue cadeia, versão corrigida e impacto; se a correção segura não for clara, registre como pendência.
- Não introduza ESLint: Oxlint é o lint oficial atual.

## 10. Critérios de aceite e parada

A Etapa 3 só pode ser recomendada para aprovação se:
- Supabase local e migrations estiverem reproduzíveis.
- Modelo `sectors/profiles` e constraints estiverem alinhados aos documentos.
- RLS e GRANTs estiverem aplicados e comprovados por pgTAP.
- Auth mínimo funcionar localmente com sessão real e troca obrigatória de senha.
- Nenhuma chave privilegiada ou dado real estiver no frontend/Git.
- Edge Function estiver testada se incluída; caso contrário, o motivo e o escopo pendente devem estar explícitos.
- Typecheck, oxlint e build passarem.
- `npm audit` estiver reavaliado e sem correção arriscada automática.
- Documentação e instruções locais forem suficientes para repetir a configuração.

Ao concluir:
1. Atualize `docs/16-estado-atual.md` com resumo conciso, commit, testes executados e pendências.
2. Atualize `docs/10-roadmap.md` com o resultado real; não marque aprovada sem aprovação explícita do usuário.
3. Atualize decisões/documentação de segurança somente se houver mudança efetiva.
4. Confira `git diff`, `git status`, segredos e arquivos ignorados.
5. Faça commit na branch `main`, sem deploy.
6. Responda de forma curta: resultado, arquivos, testes/evidências, limitações e próximo passo.
7. **Pare e aguarde revisão/aprovação do usuário. Não inicie a Etapa 4.**
