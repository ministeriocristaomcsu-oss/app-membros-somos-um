-- Ofertas do evento: forma de pagamento de quem já entregou (Pix, dinheiro, cartão de débito ou de crédito).
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws). Não apaga nada.
alter table public.ofertas_evento add column if not exists forma_pagamento text
  check (forma_pagamento in ('pix', 'dinheiro', 'debito', 'credito'));
