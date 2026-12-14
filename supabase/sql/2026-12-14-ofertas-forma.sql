-- Forma de pagamento (Pix, dinheiro, cartão de débito ou de crédito) em TODOS os eventos:
-- ofertas do evento e inscrições pagas (ex.: jantar). Regra do Anderson, 14/12/2026.
-- Rodar uma vez no SQL Editor do Supabase (projeto kucctooazibqfzlmqsws). Não apaga nada.
alter table public.ofertas_evento add column if not exists forma_pagamento text
  check (forma_pagamento in ('pix', 'dinheiro', 'debito', 'credito'));
alter table public.inscricoes_evento add column if not exists forma_pagamento text
  check (forma_pagamento in ('pix', 'dinheiro', 'debito', 'credito'));

-- O público continua sem poder se marcar como pago (nem escolher a forma)
drop policy if exists "publico envia inscricao" on public.inscricoes_evento;
create policy "publico envia inscricao" on public.inscricoes_evento for insert to anon, authenticated
  with check (public.inscricao_aberta(evento) and observacoes = '' and not pago and pago_em is null and forma_pagamento is null);
