# App de membros — Ministério Cristão Somos Um

Site estático (HTML puro, sem build) publicado no Cloudflare Pages: https://ministeriocristaosomosum.com.br (também em https://app-membros-somos-um.pages.dev). Cada push na `main` publica sozinho.

- `index.html`: app da secretaria (membros, aniversários, Kids e Jovens, visitantes, pedidos)
- `atualizar.html`: link público para o membro atualizar o cadastro
- `cadastro-kids.html`: link público para os pais cadastrarem os filhos (chega em Pedidos; `cartaz-kids.html` imprime o QR)
- `festas-datas.js`: calendário e textos das datas festivas (Páscoa, Dia das Mães, Natal...). Aparecem sozinhas na Minha Somos Um (`festas.js`, desenhos em `festas-arte.js`) e no aviso das 8h no celular (`functions/api/festa.js`)
- `banner.js`: arte de um culto ou evento no topo da Minha Somos Um e da agenda pública, com botão de convite. Some sozinha na data marcada
- `visitante.html`: cadastro de visitantes pelo QR code
- `presenca.html`: presença pelo QR code (o membro digita o WhatsApp e marca ele e os filhos); `cartaz-presenca.html?c=<código>` imprime o QR de cada culto ou célula
- `tesouraria.js`: aba Tesouraria (caixa da igreja). Só quem é tesoureiro em Ajustes → Acessos vê; o banco bloqueia os outros (`supabase/sql/2026-11-22-tesouraria.sql`)
- `duas-etapas.js`: verificação em duas etapas dos administradores (senha + código do celular), código de emergência e o quadro em Ajustes → Acessos. Quem exige é o banco (`supabase/sql/2026-12-27-duas-etapas.sql`, com a chave `duas_etapas_config.exigir` e as instruções para voltar atrás)
- `patrimonio.js`: aba Patrimônio (inventário do que é da igreja: foto, local, estado, valor, responsável, empréstimo, conferência anual e baixa). `patrimonio.html` imprime o relatório e as etiquetas com QR code; `patrimonio-dados.js` tem as listas usadas nos dois. Banco: `supabase/sql/2026-12-23-patrimonio.sql`
- `termos.js`: Patrimônio → Termos de doação (a igreja recebe ou doa). A pessoa assina em `termo.html?t=<token>`; `termo-dados.js` tem o texto do termo, a folha, o campo de assinatura e o PDF. Assinaturas só entram pelas funções do banco (`supabase/sql/2026-12-23-termos-doacao.sql`) e o termo assinado não muda mais
- `escalas.js`: aba Escalas da Diaconia (cultos, voluntários, avisos, lembretes por WhatsApp e card do culto). Usa as tabelas do antigo app das Escalas; para liberar a quem tem acesso ao app, rodar `supabase/sql/2026-11-22-escalas.sql`
- `certificado.html`: certificado de apresentação de criança (3 modelos, imprimir ou salvar em PDF); logos em `img/`
- `supabase/sql/2026-11-22-presenca.sql`: tabelas da presença (atividades, presencas, ausencias_contatos)
- `supabase/functions/resumo-diario`: e-mail das 7h (inclui "Sentimos falta": 3 semanas sem presença) (Edge Function do Supabase; não é publicada pela Netlify)

Banco: Supabase `kucctooazibqfzlmqsws`. Na Netlify: sem comando de build, pasta de publicação `.` (raiz).

Publicação: cada envio na branch main publica sozinho na Netlify (repositório público desde 13/11/2026; não há dados de membros nem senhas no código).

## Testes automáticos

A pasta `testes/` tem os testes automáticos (navegador de verdade + banco simulado, sem tocar no banco real).
Rodam sozinhos no GitHub a cada envio e em cada PR (`.github/workflows/testes.yml`). Para rodar no computador: veja `testes/README.md`.
