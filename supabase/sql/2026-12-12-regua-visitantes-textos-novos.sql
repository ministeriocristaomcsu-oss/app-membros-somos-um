-- Régua de visitantes: textos novos dos dias 0, 3, 7 e 30 (Anderson aprovou em 12/12/2026).
-- Textos anteriores: supabase/sql/2026-12-06-regua-visitantes-culto.sql
update config_mensagens set texto = $t$Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Que alegria ter você com a gente! Obrigado pela visita. Você é muito bem-vindo e a casa é sua. 🏠❤️

Salva este número: por aqui a gente avisa dos cultos e eventos.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda$t$, atualizado_em = now() where tipo = 'visitante_d0';

update config_mensagens set texto = $t$Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Ficamos felizes com a sua visita e já estamos com saudade! Deus tem coisas lindas preparadas, e vai ser bom viver isso juntos. 🙌

{culto}

📍 Rua Jerônimo Alberti, 204 – Arruda, Colombo

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda$t$, atualizado_em = now() where tipo = 'visitante_d3';

update config_mensagens set texto = $t$Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Nesta semana separamos um tempo para orar por você e pela sua família. 🙏

Tem algo que a gente possa levar a Deus em oração? Pode responder aqui, com toda a confiança.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda$t$, atualizado_em = now() where tipo = 'visitante_d7';

update config_mensagens set texto = $t$Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Já faz um mês da sua visita, e você continua no nosso coração. 💛

Como você está? Se quiser conversar, o pastor pode te ligar ou fazer uma visita. É só responder aqui com o melhor dia e horário.

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda$t$, atualizado_em = now() where tipo = 'visitante_d30';

-- Dia 15 volta para a régua com a palavra de ânimo (opção 15-A, escolhida em 12/12/2026)
update config_mensagens set texto = $t$Olá, {nome}! Tudo bem? 😊

Aqui é do Ministério Cristão Somos Um. Lembramos de você hoje e queremos deixar uma palavra para o seu dia:

📖 "Venham a mim, todos os que estão cansados e sobrecarregados, e eu darei descanso a vocês." (Mateus 11:28)

Que Deus te encha de paz nesta semana. 🙏

{culto}

Ministério Cristão Somos Um – Resgatando Vidas
📸 Instagram: https://www.instagram.com/mcsomosum
📅 Agenda da igreja: https://ministeriocristaosomosum.com.br/agenda$t$, atualizado_em = now() where tipo = 'visitante_d15';
