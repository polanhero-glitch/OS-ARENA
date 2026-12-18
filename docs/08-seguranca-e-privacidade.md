# 08 — Segurança e privacidade

## Princípios
- Contas individuais e sem cadastro público.
- Menor privilégio.
- Autorização no banco, não só na interface.
- Dados mínimos necessários.
- Segredos fora do Git.
- Fotos acessíveis somente a usuários autorizados para a OS.

## Supabase
- RLS em todas as tabelas acessíveis pelo cliente.
- Políticas claras por papel e setor.
- Nunca colocar `service_role` no frontend.
- Nunca usar `user_metadata` editável como fonte de autoridade para papel.
- Testar leitura, inserção, atualização e exclusão por perfil.
- Views, funções e buckets também precisam ser avaliados quanto a RLS/permissões.
- Restringir Storage por caminho/OS e autorização real.

## Ameaças a testar
- Funcionário tenta criar OS via chamada direta.
- Funcionário tenta alterar papel ou setor.
- Funcionário consulta OS de setor não autorizado.
- Usuário desativado reutiliza sessão.
- URL de foto é compartilhada indevidamente.
- Upload de arquivo excessivo ou tipo não permitido.
- Duplo envio ou alteração concorrente.
- Exposição acidental de dados em logs ou mensagens de erro.

## Privacidade
Não usar dados reais de funcionários no desenvolvimento/testes sem autorização. Preferir dados fictícios. Não colocar segredos, credenciais, tokens, chaves ou arquivos `.env` no repositório.

## Limite
Skills não substituem revisão de segurança. Antes do piloto, executar testes de autorização/RLS e revisão humana dos riscos.