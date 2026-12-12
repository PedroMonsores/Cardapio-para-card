# Cardápio digital com pedido pelo WhatsApp

**Demo:** https://cardapio-portifolio.vercel.app · [loja de demonstração](https://cardapio-portifolio.vercel.app/demo) · [pedido na mesa 7](https://cardapio-portifolio.vercel.app/demo?mesa=7)

Cardápio aberto por link ou QR code: o cliente monta o pedido num carrinho e envia ao
estabelecimento pelo WhatsApp com a mensagem pronta. O dono mantém itens, preços e
esgotados num painel pelo celular. Várias lojas no mesmo sistema.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS ·
Supabase (Postgres, Auth, Storage, RLS) · Vercel.

## Vitrine

A versão pública roda sem banco: a loja `/demo` usa dados locais, fica sempre aberta e o
pedido abre o WhatsApp com a mensagem pronta (para um número fictício, sem gravar). O painel exige login
e aparece em capturas com dados de exemplo. Para publicar assim, importe o repositório na
Vercel sem nenhuma variável de ambiente.

**Como o cliente pede**

<img src="docs/vitrine/cliente-1-cardapio.webp" width="160" alt="Cardápio"> <img src="docs/vitrine/cliente-2-item.webp" width="160" alt="Item com opções"> <img src="docs/vitrine/cliente-3-carrinho.webp" width="160" alt="Carrinho"> <img src="docs/vitrine/cliente-4-checkout.webp" width="160" alt="Checkout"> <img src="docs/vitrine/cliente-5-pix.webp" width="160" alt="Pix copia e cola">

**Painel do dono** (dados de exemplo)

<img src="docs/vitrine/painel-metricas.webp" width="160" alt="Métricas"> <img src="docs/vitrine/painel-pedidos.webp" width="160" alt="Pedidos"> <img src="docs/vitrine/painel-cardapio.webp" width="160" alt="Cardápio no painel"> <img src="docs/vitrine/painel-item.webp" width="160" alt="Edição de item"> <img src="docs/vitrine/painel-loja.webp" width="160" alt="Configurações da loja"> <img src="docs/vitrine/painel-qr.webp" width="160" alt="QR code">

## Estado do projeto

| Fase | Conteúdo | Situação |
| --- | --- | --- |
| 1. Fundação | Modelo de dados, RLS por loja, login, rotas por loja, deploy | Código pronto; falta criar o projeto no Supabase e o deploy |
| 2. Cardápio e carrinho | Interface do cardápio, busca, opções e adicionais, carrinho salvo no navegador | Pronta (RF-01 a RF-14) |
| 3. Checkout e WhatsApp | Entrega, retirada ou mesa, pagamento, recálculo no servidor, pedido numerado, mensagem `wa.me` | Pronta (RF-15 a RF-21) |
| 4. Painel e QR code | Itens, preços, fotos, opções, esgotado, loja, bairros, QR e PDF das mesas, recuperação de senha | Código pronto (RF-22 a RF-30); falta testar com o Supabase |
| 5. Piloto | Uma loja real por 30 dias | Preparado: limite por IP, métricas no painel, privacidade e [roteiro](docs/piloto.md); falta a loja e o Supabase |
| 6. Pós-MVP | Lista de pedidos no painel, link de conferência na mensagem, Pix copia e cola com o valor | Código pronto; falta testar com o Supabase |

## Estrutura

```
supabase/
  migrations/…_fundacao.sql   tabelas, RLS, numeração de pedidos, bucket de fotos
  migrations/…_piloto.sql     limite por IP, visitas por dia, anonimização (LGPD)
  migrations/…_pos_mvp.sql    cidade da loja (exigida no Pix)
  seed.sql                    loja "demo" com açaí, hambúrgueres, bebidas e bairros
scripts/criar-dono.mjs        cria o login do dono e liga à loja
src/
  proxy.ts                    renova a sessão e protege /painel
  lib/cardapio.ts             leitura pública do cardápio, em cache por loja
  lib/carrinho/               preços e carrinho em funções puras (reaproveitados na loja virtual)
  lib/horario.ts              aberto/fechado no fuso America/Maceio
  lib/pedido/                 recálculo do pedido no servidor e mensagem do WhatsApp
  lib/painel/                 sessão, leituras, validação (zod) e fotos do painel
  lib/qr/pdf.ts               PDF A4 com QR em vetor, 4 cartões por folha
  lib/piloto/                 métricas do piloto e tempo de visita
docs/piloto.md                roteiro do piloto: checklist, treinamento e rotina semanal
  lib/painel.ts               sessão e loja do usuário (camada de acesso)
  lib/supabase/               clientes: servidor (com sessão) e público (sem sessão)
  app/[slug]/                 cardápio público da loja (_componentes: item, carrinho, folhas)
  app/entrar/                 login
  app/painel/                 painel do dono: pedidos/, cardapio/, loja/, qr/, nova-senha/
  app/auth/confirmar/         destino dos links de e-mail (recuperação de senha)
```

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Aplique o banco. Escolha uma opção:
   - **SQL Editor do Supabase:** cole e rode, na ordem, os arquivos de `supabase/migrations/` e depois `supabase/seed.sql`.
   - **CLI:** `npx supabase login`, `npx supabase link --project-ref <ref>`, `npm run db:push`; depois rode o `seed.sql` no SQL Editor.
3. Copie `.env.example` para `.env.local` e preencha com as chaves do projeto
   (Project Settings › API Keys).
4. Instale e crie o login do dono da loja demo:
   ```bash
   npm install
   npm run criar-dono -- demo voce@exemplo.com uma-senha-forte
   ```
5. Rode `npm run dev` e abra:
   - `http://localhost:3000/demo`: cardápio público
   - `http://localhost:3000/entrar`: login do painel

Sem `.env.local`, o app sobe e faz build mesmo assim: `/demo` usa uma cópia local do
seed (`src/lib/cardapio-exemplo.ts`) e as outras lojas respondem "não encontrada".

## Deploy na Vercel

1. Suba o repositório para o GitHub e importe na Vercel.
2. Em Settings › Environment Variables, cadastre `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. A chave secreta é usada
   só no servidor, para gravar os pedidos.
3. No Supabase, em Authentication › URL Configuration, coloque a URL da Vercel em
   *Site URL* e adicione `https://<seu-domínio>/auth/confirmar` (e
   `http://localhost:3000/auth/confirmar` para testes) em *Redirect URLs*. Sem isso, o link
   de recuperação de senha não volta para o painel.
4. O envio de e-mail padrão do Supabase tem limite baixo de mensagens por hora. Antes do
   piloto, configure um SMTP próprio em Authentication › Emails.

A Vercel cuida do HTTPS. Para cobrar das lojas, confira os termos do plano: o plano
gratuito (Hobby) é para uso não comercial.

## Decisões técnicas

- **Multi-loja com RLS:** toda tabela tem `loja_id`; as políticas usam `eh_membro()`.
  Chaves compostas impedem, por exemplo, um item apontar para a categoria de outra loja.
- **Dinheiro em centavos** (inteiros), para não errar arredondamento.
- **Pedidos:** o navegador manda só ids, quantidades e o total que o cliente viu. O
  servidor relê o cardápio sem cache, recalcula tudo, confere horário, pedido mínimo e
  troco, e só então grava com a chave secreta. Se o total não bater (preço mudou ou foi
  adulterado), o carrinho volta corrigido com aviso. A numeração (#1, #2…) é por loja,
  feita por trigger.
- **WhatsApp:** a mensagem é montada no servidor (`lib/pedido/mensagem.ts`) e aberta por
  `https://wa.me/<número>?text=…`, sem API paga. Sem Supabase, o pedido sai como
  "demonstração" e não é gravado.
- **Mesa:** o QR da mesa abre `/<loja>?mesa=7`; o checkout preenche a mesa e não pede
  endereço.
- **Cache:** o cardápio público usa `"use cache"` com a tag `loja:<slug>`. O painel vai
  chamar `updateTag` ao salvar, e o cliente vê a mudança na hora.
- **Sessão:** só o painel e o login passam pelo `proxy.ts`. Com Cache Components, a
  leitura de cookies fica dentro de `<Suspense>`.
- **Carrinho:** `lib/carrinho` não conhece WhatsApp, mesa nem cardápio. Fica no
  `localStorage` por loja (vale 24 h) e, ao abrir a página, é conferido com o cardápio
  atual: atualiza preços e remove o que esgotou, com aviso ao cliente.
- **Painel:** cada ação confere a sessão e a loja do usuário, valida com zod, grava com
  a sessão do dono (a RLS barra outra loja) e chama `updateTag` com a tag da loja: o
  cardápio público e o painel mostram a mudança na hora.
- **Fotos:** reduzidas no navegador (até 1200 px, WebP; JPEG se o navegador não gerar
  WebP) e enviadas direto ao Storage, na pasta da loja. Foto trocada ou item excluído
  apaga o arquivo antigo.
- **QR code:** `/painel/qr/pdf` gera o PDF no servidor (QR geral ou mesas `?de=1&ate=12`);
  o QR é desenhado em vetor para imprimir nítido.
- **Limite de pedidos:** no máximo 5 pedidos do mesmo IP por loja em 10 minutos. O IP é
  guardado só como hash com sal secreto.
- **Métricas do piloto:** o navegador conta uma visita por sessão (`registrar_visita`) e
  manda o tempo desde a abertura do cardápio; o painel mostra visitas, pedidos,
  conversão, ticket médio e a mediana do tempo nos últimos 7 e 30 dias.
- **Pix copia e cola:** BR Code estático (padrão EMV do Banco Central) gerado no servidor
  com o valor do pedido (`lib/pedido/pix.ts`, testado contra o exemplo do manual). Com
  Pix, a tela de pedido pronto mostra o código antes de abrir o WhatsApp. Chave de
  telefone precisa estar como `+55` + DDD + número.
- **Conferência do pedido:** a mensagem termina com o link `/painel/pedidos/<número>`.
  Quem atende precisa estar logado no painel (crie um login com `criar-dono`) e vê o
  pedido como foi gravado, mesmo que o cliente tenha editado a mensagem.
- **Lista de pedidos:** `/painel/pedidos` mostra os pedidos do dia (com navegação por
  dia) e se atualiza sozinha a cada 30 segundos.
- **Privacidade:** aviso em `/privacidade`, linkado no cardápio e no checkout.
  `anonimizar_pedidos_antigos(90)` apaga nome, endereço e hash do IP de pedidos antigos;
  o agendamento com `pg_cron` está no roteiro do piloto.
- **Aberto/fechado** é calculado no navegador, para o cardápio continuar em cache.
- O endereço da loja (`slug`) não pode usar nomes de rotas do app (`painel`, `entrar`…).

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run typecheck` | Gera os tipos de rota e roda o TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Testes unitários (Vitest): preços, carrinho, horários, pedido, mensagem, painel, PDF e métricas |
| `npm run criar-dono -- <slug> <email> <senha>` | Cria o login do dono e liga à loja |
| `npm run db:push` | Aplica as migrações no projeto Supabase vinculado |
