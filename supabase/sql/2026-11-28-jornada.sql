-- Jornada do membro (discipulado): três datas novas no cadastro.
-- O resto da jornada (visitante, batismo, membro, servindo) o app já sabe pelos dados que existem.
alter table public.membros
  add column if not exists aceitou_jesus date,       -- decisão de fé (aceitou Jesus)
  add column if not exists discipulado_inicio date,  -- começou o discipulado / curso de membros
  add column if not exists discipulado_fim date;     -- concluiu o discipulado
