# Roteiro do piloto

O piloto dura 30 dias com uma loja real de Maceió. Ele termina bem quando a loja recebe
pedidos de clientes pelo cardápio toda semana e o dono mantém o cardápio sozinho.

## Critérios para avançar (PRD)

| Critério | Meta | Onde ver |
| --- | --- | --- |
| Tempo do cliente até gerar o pedido | Mediana até 2 min | Painel › Início › “Tempo até o pedido” |
| Conversão de visita em pedido gerado | Medir no piloto e definir a meta depois | Painel › Início › “Conversão” |
| Tempo do dono para marcar um item como esgotado | Até 10 s pelo celular | Cronometrar na entrega (seção Treinamento) |
| Pedidos que o atendente precisa corrigir ou completar | Menos de 1 em 10 | Perguntar ao atendente na semana 1 e na semana 4 |
| Carregamento do cardápio em 4G | Até 2 s | Lighthouse, perfil móvel |
| Uso real | Pedido gerado nos últimos 7 dias | Painel › Início › “Pedidos gerados” |

“Pedido gerado” é o pedido registrado quando o cliente toca em enviar no cardápio. O cliente
ainda pode desistir no WhatsApp, então compare com os pedidos que o atendente recebeu.

## Antes de começar

### Infraestrutura

- [ ] Projeto no Supabase criado.
- [ ] Migrações aplicadas, na ordem: `20261212000000_fundacao.sql`, `20261212010000_piloto.sql` e `20261212020000_pos_mvp.sql`.
- [ ] Authentication › URL Configuration: *Site URL* com o domínio final; `https://<domínio>/auth/confirmar` em *Redirect URLs*.
- [ ] Authentication › Emails: SMTP próprio configurado. O envio padrão do Supabase tem limite baixo por hora.
- [ ] Projeto na Vercel com `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`.
- [ ] Plano de hospedagem conferido: o plano gratuito da Vercel (Hobby) é para uso não comercial, e projetos gratuitos do Supabase pausam sem uso. Confira os termos atuais antes de cobrar da loja.
- [ ] Anonimização agendada (LGPD). No Supabase, ative a extensão `pg_cron` em Database › Extensions e rode no SQL Editor:

  ```sql
  select cron.schedule(
    'anonimizar-pedidos',
    '0 4 * * *',
    $$select public.anonimizar_pedidos_antigos(90)$$
  );
  ```

### Loja

- [ ] Loja criada no SQL Editor (o endereço `slug` não muda depois):

  ```sql
  insert into public.lojas (slug, nome, whatsapp)
  values ('nome-da-loja', 'Nome da Loja', '5582999999999');
  ```

- [ ] Login do dono: `npm run criar-dono -- nome-da-loja email@dono.com senha-provisoria`. Peça para ele trocar a senha em “Esqueci minha senha”.
- [ ] Dados da loja em Painel › Loja: logo, WhatsApp (teste com “Testar envio”), horário, pedido mínimo, formas de pagamento, chave Pix, bairros e taxas.
- [ ] Cardápio cadastrado **pelo dono, com você ao lado**, a partir do cardápio atual (foto, PDF ou papel). Este é o critério do roadmap para começar o piloto: o dono cadastra sem ajuda. Anote onde ele travou.
- [ ] Fotos dos itens mais pedidos. Foto de celular serve; o sistema reduz o tamanho sozinho.
- [ ] QR codes impressos em Painel › QR code: o geral para balcão e sacolas, e os das mesas, se houver.
- [ ] Pedido de teste completo em Android, iPhone e WhatsApp Web: entrega, retirada e mesa. Confira número do pedido, total e endereço na mensagem.
- [ ] Link do cardápio no Instagram da loja e na mensagem automática do WhatsApp Business.

## Treinamento do dono (15 min)

Faça no celular do dono, com o cardápio já cadastrado.

1. **Entrar no painel** (2 min). Abrir `/entrar`, salvar o atalho na tela inicial do celular.
2. **Marcar esgotado** (3 min). Painel › Cardápio, tocar em “Disponível” de um item. Cronometre: meta de até 10 s. Mostre também esgotado em uma opção (ex.: um complemento).
3. **Mudar preço** (2 min). Tocar no preço, digitar e sair do campo; esperar o “✓ salvo”.
4. **Fechar a loja fora do horário** (2 min). Painel › Loja › “Fechada agora” e voltar para “Seguir o horário”.
5. **Ver o cardápio como o cliente** (3 min). Abrir o link da loja, montar um pedido e enviar para o próprio WhatsApp.
6. **Ler o painel** (3 min). Painel › Início: visitas, pedidos gerados e conversão.

Combine que, na primeira semana, ele avisa qualquer dúvida pelo WhatsApp.

## Rotina semanal

Toda semana, de preferência no mesmo dia:

1. Copie os números de Painel › Início › “Últimos 7 dias” para a tabela abaixo.
2. Pergunte ao dono ou atendente:
   - Quantos pedidos chegaram pelo cardápio? (compare com “Pedidos gerados”)
   - Algum pedido chegou errado, incompleto ou precisou de pergunta ao cliente?
   - Algum cliente reclamou ou teve dificuldade?
   - O que você deixou de atualizar no cardápio, e por quê?
3. Registre os problemas e o que foi ajustado.

| Semana | Visitas | Pedidos gerados | Pedidos que chegaram | Conversão | Tempo até o pedido | Pedidos com correção | Ajustes feitos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |
| 4 | | | | | | | |

## Ao final dos 30 dias

- Revise a tabela com o dono e compare com as metas acima.
- Defina a meta de conversão para as próximas lojas a partir do que foi medido.
- Decida o que entra no pós-MVP (Fase 6 do PRD): lista de pedidos no painel, link do pedido na mensagem, Pix copia e cola.
- Peça um depoimento curto e, se ele autorizar, use o cardápio da loja como caso para vender às próximas.
