-- 2026-12-06 (2): régua de visitantes com {culto} (convite do próximo culto da Agenda) e pedido de oração
-- Rodar só depois que o app e a edge function resumo-diario souberem trocar {culto}.
update config_mensagens set texto = 'Olá, {nome}! 👋 Que alegria ter você com a gente no culto do Ministério Cristão Somos Um! Muito obrigado pela sua visita. 🙏

Já estamos orando por você e pela sua família. Se tiver algum pedido de oração, é só responder esta mensagem.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda' where tipo = 'visitante_d0';
update config_mensagens set texto = 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Foi muito bom te receber com a gente, e seguimos orando por você! 🙏 Queremos muito estar com você de novo.

{culto}

Se tiver algum pedido de oração, é só responder esta mensagem.
📍 Rua Jerônimo Alberti, 204 – Arruda, Colombo

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda' where tipo = 'visitante_d3';
update config_mensagens set texto = 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Nesta semana estamos orando por você! 🙏

Tem algum pedido de oração que a gente possa levar a Deus? É só responder esta mensagem. Pode contar com a gente.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda' where tipo = 'visitante_d7';
update config_mensagens set texto = 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Seguimos orando por você! 🙏 Queremos te conhecer melhor: que tal um café com a gente depois do culto? ☕ Responde aqui que a gente combina!

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda' where tipo = 'visitante_d15';
update config_mensagens set texto = 'Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Faz um mês que você nos visitou e continuamos orando por você com carinho. 💒

Como você está? Se quiser, o pastor pode te ligar ou fazer uma visita. E se tiver algum pedido de oração, é só responder.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda' where tipo = 'visitante_d30';
