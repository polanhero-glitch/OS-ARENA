-- Seed local de desenvolvimento: apenas cadastros fictícios.
-- Não cria usuários, perfis, senhas nem OS. O primeiro gestor é criado pelo
-- procedimento manual de bootstrap (docs/18-auth-local.md); as OS são abertas
-- pelo app ou pelos testes.
insert into public.sectors (name, active) values
  ('Setor Alfa', true),
  ('Setor Beta', true),
  ('Setor Gama', true),
  ('Setor Arquivado', false)
on conflict do nothing;

insert into public.categories (name, active) values
  ('Elétrica', true),
  ('Hidráulica', true),
  ('Climatização', true),
  ('Estrutura', true),
  ('Categoria Arquivada', false)
on conflict do nothing;

insert into public.locations (name, active) values
  ('Bloco 1 — Térreo', true),
  ('Bloco 1 — Piso superior', true),
  ('Bloco 2', true),
  ('Área externa', true),
  ('Local Arquivado', false)
on conflict do nothing;
