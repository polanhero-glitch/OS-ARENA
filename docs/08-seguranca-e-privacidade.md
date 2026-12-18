# 08 — Segurança e privacidade

## Princípios
Contas individuais, sem cadastro público, menor privilégio, autorização no banco, dados mínimos, segredos fora do Git e fotos acessíveis somente a quem pode consultar a OS.

## Supabase
- Signup público e login anônimo desabilitados.
- Frontend usa chave publicável; chave secreta somente em Edge Function.
- RLS em todas as tabelas expostas; GRANT explícito somente a `authenticated`, por tabela/operação; `anon` sem acesso.
- Políticas `TO authenticated` com predicado de usuário ativo, papel e setor.
- UPDATE com USING e WITH CHECK; UPDATE também exige política SELECT.
- Papel, atividade e setor obtidos de `profiles`, nunca de `user_metadata`.
- Funcionário tem um único `sector_id`; gestor pode não ter setor.
- Funções privilegiadas com privilégio mínimo, `search_path` fixo e EXECUTE restrito.
- Views, se usadas, devem respeitar RLS (`security_invoker = true`) ou ser substituídas por RPC de projeção mínima.

## Privacidade dos perfis
Não conceder SELECT de todos os campos/linhas de `profiles` a funcionários. Funcionário lê o próprio perfil. Gestores leem perfis para administração. Para adicionar participante, RPC segura verifica que o solicitante é gestor ou participante da OS e retorna somente ID/nome de funcionários ativos do setor; inserção de participante valida o mesmo escopo. Não expor e-mail, papel ou outros campos de administração aos colegas sem necessidade.

## Fotos e Storage
Bucket privado. Reserva de metadado pending antes do upload; trigger serializa limite de dez por OS; policy de Storage exige reserva correspondente e acesso à OS. Leitura apenas para metadados/objetos ready. Limite 5 MB e MIME permitido. URLs assinadas expiram em uma hora. Testar tentativa direta de upload sem reserva, 11ª foto e concorrência.

## Ameaças a mitigar/testar
- Funcionário cria/edita OS via API.
- Funcionário altera papel ou setor.
- Funcionário acessa setor alheio.
- Funcionário consulta perfil completo de colega.
- Usuário desativado usa token ainda válido.
- URL de foto compartilhada indevidamente.
- Upload sem reserva, arquivo excessivo ou 11ª foto concorrente.
- Duplo envio/concorrência de status.
- Exposição de segredos ou dados pessoais em logs.

## Bootstrap
Primeiro gestor deve ser criado uma única vez pelo responsável do projeto, em ambiente confiável, sem endpoint público e sem colocar chave secreta em frontend/repositório. Depois, fluxo normal de gestores pela Edge Function.

## Repositório público
O usuário decidiu manter o repositório público por enquanto. Portanto, é proibido adicionar credenciais, chaves, senhas temporárias reais, dados reais de funcionários, fotos operacionais, URLs privadas ou informações internas sensíveis. Usar dados fictícios em seeds/testes. Reavaliar a visibilidade antes de piloto/código com dados reais.

## Privacidade operacional
Fotos devem evitar pessoas identificáveis sempre que possível. Dados pessoais limitados ao necessário. O aviso de segurança do app não substitui procedimentos, treinamentos e permissões de trabalho da arena.

## Revisão
Antes do piloto, suíte RLS verde, revisão de segurança e conferência manual do Storage e das Edge Functions. Skills não substituem revisão humana.
