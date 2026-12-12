-- 2026-12-12: cadastro de quem aceitou Jesus (link /aceitei) + régua "Novo na fé"
-- Quem aceita Jesus entra na mesma lista dos visitantes, com a data da decisão.
-- Se o WhatsApp já estiver na lista de visitantes, junta no mesmo cadastro.
-- Se já for membro (mesmo WhatsApp), marca "Aceitou Jesus em" no cadastro de membro e liga os dois.

-- 1) Data da decisão no cadastro de visitante
alter table public.visitantes add column if not exists aceitou_jesus date;

-- 2) Textos da régua "Novo na fé" (tipos decisao_f0 ... decisao_f30)
alter table public.config_mensagens drop constraint if exists config_mensagens_tipo_check;
alter table public.config_mensagens add constraint config_mensagens_tipo_check check (tipo = any (array[
  'aniversario','casamento','visitante_d0','visitante_d3','visitante_d7','visitante_d15','visitante_d30','ausente',
  'decisao_f0','decisao_f2','decisao_f7','decisao_f15','decisao_f30']));

insert into public.config_mensagens (tipo, texto) values
('decisao_f0', 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Que alegria a sua decisão de entregar a sua vida a Jesus! 🙌❤️ Hoje é um dia de festa no céu, e aqui na terra também.

"Se alguém está em Cristo, é nova criação. As coisas antigas já passaram; eis que surgiram coisas novas!" (2 Coríntios 5:17)

Salve este número: vamos caminhar com você nesta nova fase. Se precisar de oração ou de alguém para conversar, é só responder esta mensagem.

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda'),
('decisao_f2', 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Estamos orando por você nesta nova caminhada com Jesus! 🙏

Uma dica para começar: leia um capítulo por dia do Evangelho de João e converse com Deus do seu jeito, como quem fala com um Pai. Se tiver alguma dúvida ou um pedido de oração, é só responder aqui.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda'),
('decisao_f7', 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Faz uma semana da sua decisão por Jesus, e queremos te ajudar a dar os próximos passos! 📖

Temos o discipulado: encontros simples para conhecer melhor a Bíblia, a fé e a nossa família da igreja. Quer participar? Me fala o melhor dia e horário para você.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda'),
('decisao_f15', 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Passando para saber como você está! Continuamos orando por você. 🙏

Tem algum pedido de oração que a gente possa levar a Deus? Pode responder aqui. E lembre: você não está sozinho(a), tem uma família te esperando.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda'),
('decisao_f30', 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Já faz um mês da sua decisão por Jesus! 🎉 Queremos muito saber como está a sua caminhada.

O pastor gostaria de conversar com você, por ligação ou numa visita, e também te contar sobre o batismo nas águas, o próximo passo de quem aceitou Jesus. 💧 Qual o melhor dia para você?

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda')
on conflict (tipo) do nothing;

-- 3) Cadastro repetido pelo WhatsApp: guarda a data da decisão no cadastro que já existe
create or replace function public.visitante_repetido()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  d text := regexp_replace(new.telefone, '\D', '', 'g');
  existente uuid;
  mid uuid;
begin
  -- Pelo link público, a data da decisão é sempre a de hoje
  if new.aceitou_jesus is not null and new.origem = 'qrcode' then
    new.aceitou_jesus := (now() at time zone 'America/Sao_Paulo')::date;
  end if;
  if length(d) < 10 then return new; end if;
  select id into existente from public.visitantes
   where right(regexp_replace(telefone, '\D', '', 'g'), 10) = right(d, 10)
   order by criado_em desc limit 1;
  if existente is null then return new; end if;
  update public.visitantes set
    visitas = visitas + case when ultima_visita < new.ultima_visita then 1 else 0 end,
    ultima_visita = greatest(ultima_visita, new.ultima_visita),
    pedido_oracao = case when new.pedido_oracao <> '' then trim(both from pedido_oracao || E'\n' || new.pedido_oracao) else pedido_oracao end,
    quer_contato_pastor = quer_contato_pastor or new.quer_contato_pastor,
    aceita_mensagens = new.aceita_mensagens,
    lgpd_consentimento = lgpd_consentimento or new.lgpd_consentimento,
    aceitou_jesus = coalesce(aceitou_jesus, new.aceitou_jesus),
    bairro = case when bairro = '' then new.bairro else bairro end,
    situacao = case when situacao = 'arquivado' then 'acompanhando' else situacao end,
    atualizado_em = now()
  where id = existente;
  -- Decisão por Jesus: se a pessoa já é membro (ligada ou com o mesmo WhatsApp), marca a data no cadastro de membro
  if new.aceitou_jesus is not null then
    select membro_id into mid from public.visitantes where id = existente;
    if mid is null then
      select id into mid from public.membros
       where right(regexp_replace(coalesce(telefone, ''), '\D', '', 'g'), 10) = right(d, 10)
       order by criado_em limit 1;
      if mid is not null then update public.visitantes set membro_id = mid where id = existente; end if;
    end if;
    if mid is not null then
      update public.membros set aceitou_jesus = coalesce(aceitou_jesus, new.aceitou_jesus) where id = mid;
    end if;
  end if;
  return null;
end $function$;

-- 4) Quem aceitou Jesus e já é membro (mesmo WhatsApp): liga ao cadastro e marca a data na Jornada
create or replace function public.decisao_liga_membro()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  d text := right(regexp_replace(new.telefone, '\D', '', 'g'), 10);
  mid uuid;
begin
  if new.aceitou_jesus is null or new.membro_id is not null or length(d) < 10 then return null; end if;
  select id into mid from public.membros
   where right(regexp_replace(coalesce(telefone, ''), '\D', '', 'g'), 10) = d
   order by criado_em limit 1;
  if mid is null then return null; end if;
  update public.membros set aceitou_jesus = coalesce(aceitou_jesus, new.aceitou_jesus) where id = mid;
  update public.visitantes set membro_id = mid where id = new.id;
  return null;
end $function$;

drop trigger if exists decisao_liga_membro on public.visitantes;
create trigger decisao_liga_membro after insert on public.visitantes
  for each row execute function public.decisao_liga_membro();

revoke execute on function public.decisao_liga_membro() from public, anon, authenticated;
