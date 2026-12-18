# Auth e banco — ambiente local (Etapa 3)

Somente ambiente local. Nada aqui cria projeto remoto, deploy ou dados reais.

## Pré-requisitos
- Docker Desktop (WSL2 no Windows) em execução.
- Node (versão do projeto) e `npm install` feito. A Supabase CLI é devDependency: use `npx supabase ...`.
- Deno, apenas para testar a Edge Function fora do runtime (`deno test`).

## Subir e resetar
```powershell
npx supabase start          # sobe o stack local (config em supabase/config.jsonc)
npx supabase db reset       # aplica migrations + supabase/seed.sql (setores fictícios)
npx supabase test db        # roda os testes pgTAP em supabase/tests/database
npx supabase status         # mostra URL da API e as chaves locais
npx supabase stop
```

## Variáveis do frontend
Copie `.env.example` para `.env.local` (ignorado pelo Git) e preencha com o que `npx supabase status` mostrar:
- `VITE_SUPABASE_URL`: URL local da API (ex.: `http://127.0.0.1:54321`).
- `VITE_SUPABASE_PUBLISHABLE_KEY`: a chave **publicável**.

Nunca coloque a chave secreta/`service_role` em variável `VITE_*`: tudo com esse prefixo vai para o navegador. Sem as variáveis, a tela de login mostra orientação de configuração.

`VITE_DEMO_MODE=true` (apenas em `npm run dev`) exibe a barra de simulação de falha. Em build de produção ela não existe.

## Primeiro gestor (bootstrap)
Não há cadastro público, rota ou função de bootstrap. Use o script local:
```powershell
$env:SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SECRET_KEY = '<chave secreta local de npx supabase status>'
node scripts/bootstrap-first-manager.mjs --email gestor@exemplo.test --name "Gestor Teste"
Remove-Item Env:SUPABASE_SECRET_KEY
```
- Recusa hosts que não sejam localhost/127.0.0.1.
- Falha se já existir gestor (regra no banco: `bootstrap_first_manager`).
- Exibe a senha temporária **uma única vez**; no primeiro acesso a troca é obrigatória.
- Se o perfil falhar, a conta Auth é apagada (sem órfãos).
- Use apenas e-mails fictícios (`@exemplo.test`). Não cole a senha em issues, commits ou prints.

Demais usuários são criados pelo gestor via Edge Function `admin-users` (JWT obrigatório; a função confere no banco se o chamador é gestor ativo). A tela de usuários do app ainda usa dados de demonstração; sua integração com a função fica para etapa a definir.

## Modelo de permissões (resumo)
- `public.sectors` e `public.profiles` com RLS ativo; papel e setor vêm de `profiles`, nunca de `user_metadata`.
- Perfil inativo ou inexistente não lê nada; com `must_change_password=true` o usuário só lê o próprio perfil.
- Gestor ativo lê todos os perfis e mantém setores (ativos e inativos); funcionário lê o próprio perfil e os setores ativos (somente id, nome e status).
- No ambiente local, o gateway (Kong) responde o preflight CORS e devolve `Access-Control-Allow-Origin: *`; a lista de origens da função é validada em `deno test`. A proteção real é o JWT.
- Criação/alteração de perfis só por RPCs `admin_*` executáveis apenas por `service_role` (chamadas pela Edge Function).
- A troca de senha zera `must_change_password` por trigger em `auth.users`.

## Conferências rápidas (SQL local)
```sql
select id, role, sector_id, active, must_change_password from public.profiles;
-- usuários Auth sem perfil (órfãos) — deve retornar vazio
select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null;
```

## Testes
- pgTAP: `npx supabase test db` (RLS, RPCs administrativas, troca de senha).
- Edge Function (unidade): `cd supabase/functions/admin-users; deno test`.
- Edge Function (runtime): `npx supabase functions serve` e chamadas HTTP com JWT de usuários fictícios.
