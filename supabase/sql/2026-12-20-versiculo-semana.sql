-- 2026-12-20 · Versículo da semana (Anderson: "vamos fazer todas")
-- O pastor/secretaria/Mídia publica na aba Agenda → "+ Versículo da semana".
-- Fica na tabela mural com tipo 'versiculo': titulo = referência, texto = versículo, versiculos = versão (NVI).
-- Na Minha Somos Um ele aparece no lugar do versículo do dia entre as datas escolhidas.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws).
alter table public.mural drop constraint if exists mural_tipo_check;
alter table public.mural add constraint mural_tipo_check check (tipo in ('aviso', 'palavra', 'testemunho', 'versiculo'));
