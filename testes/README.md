# Testes automáticos do app de membros

Esta pasta não faz parte do site: ela só confere, de forma automática, se o app continua funcionando.
Os testes abrem as páginas num navegador de verdade (Chromium), clicam, preenchem e conferem o resultado.

**Nada aqui grava no banco real.** O navegador dos testes fala com um *banco simulado*
(`apoio/banco-falso.js`), com dados fictícios (`apoio/dados.js`) e as mesmas regras de permissão do banco real.

## O que é testado

| Pasta | O que confere |
|---|---|
| `unidade/` | Regras do dia a dia: idades e faixas (Kids/Adolescentes/Jovens), aniversários em 29/02, links do WhatsApp, código Pix (CRC), valores das inscrições, agenda (culto fixo x escala), avisos das escalas, tesouraria, importação de planilha, proteção contra código malicioso em nomes. |
| `integracao/` | Login (senha errada, e-mail não confirmado, primeiro acesso, esqueci a senha), **o que cada perfil vê e pode fazer** (administrador, secretária, tesoureiro, mídia, líder de célula, pessoa sem acesso), todas as abas abrindo sem erro, falta de internet, erro do servidor, sessão vencida. |
| `e2e/` | Fluxos completos: visitante pelo QR, Aceitei Jesus, pedido de oração, inscrição com acompanhantes e Pix, comprovante, cadastro Kids pelos pais, atualização de cadastro, presença pelo QR, Minha Somos Um, agenda, cartazes; no app: parabéns pelo WhatsApp, membros, pedidos, visitantes, oração, inscrições, agenda, presença, Kids, escalas, tesouraria, listagem, certificado e página do líder. Os marcados com `@celular` rodam também na tela de celular. |
| `banco-real/` | Só quando pedido. `anon-somente-leitura.spec.js` confere, **só lendo**, que quem não tem login não vê nenhum dado no banco real. `permissoes.sql` testa as permissões de todos os perfis no banco real e **desfaz tudo no final** (nada fica gravado). |

Todo teste também falha se a página mostrar erro de JavaScript.

## Como rodar (no computador)

Precisa do Node.js 20 ou mais novo.

```bash
cd testes
npm ci                                    # primeira vez
npx playwright install chromium           # primeira vez (baixa o navegador)
npm test                                  # roda tudo (uns 30 segundos)
```

Outros comandos:

```bash
npm run unidade        # só as regras
npm run integracao     # só login e permissões
npm run e2e            # só os fluxos completos (computador + celular)
npx playwright test -g "Pix"              # só os testes com "Pix" no nome
npx playwright test --headed              # vendo o navegador abrir
npm run banco-real     # leitura no banco real (precisa de internet)
```

Permissões no banco real: Supabase → SQL Editor → colar `banco-real/permissoes.sql` → Run.
O resultado aparece como uma mensagem começando com `RESULTADO:`. Se tiver `FALHOU`, alguma permissão mudou.

## No GitHub

O arquivo `.github/workflows/testes.yml` roda tudo sozinho a cada envio para a `main` e em cada PR
(grátis, porque o repositório é público). Se algo falhar, o relatório fica em *Actions → Testes do app*.

## Quando mudar o app

- Mudou uma regra de permissão no banco? Atualize `pode()` em `apoio/banco-falso.js` e a tabela em `banco-real/permissoes.sql`.
- Criou tabela ou função nova? Inclua em `apoio/dados.js` (dados fictícios) e, se for função, em `rpc()` do banco simulado.
