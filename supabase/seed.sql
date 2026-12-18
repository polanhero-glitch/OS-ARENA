-- Seed local de desenvolvimento: apenas setores fictícios.
-- Não cria usuários, perfis nem senhas. O primeiro gestor é criado pelo
-- procedimento manual de bootstrap (docs/18-auth-local.md).
insert into public.sectors (name, active) values
  ('Setor Alfa', true),
  ('Setor Beta', true),
  ('Setor Gama', true),
  ('Setor Arquivado', false)
on conflict do nothing;
