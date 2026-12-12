-- Loja de demonstração para desenvolvimento e para mostrar a clientes.
-- Pode rodar mais de uma vez: se a loja "demo" já existir, nada muda.

do $$
declare
  v_loja uuid;
  v_acai uuid;
  v_burguer uuid;
  v_bebidas uuid;
  v_item uuid;
  v_grupo uuid;
begin
  insert into public.lojas (slug, nome, whatsapp, horarios, pedido_minimo_centavos, chave_pix)
  values (
    'demo',
    'Loja Demo',
    '5582999999999',
    '[
      {"dia": 2, "abre": "18:00", "fecha": "23:30"},
      {"dia": 3, "abre": "18:00", "fecha": "23:30"},
      {"dia": 4, "abre": "18:00", "fecha": "23:30"},
      {"dia": 5, "abre": "18:00", "fecha": "23:59"},
      {"dia": 6, "abre": "18:00", "fecha": "23:59"},
      {"dia": 0, "abre": "17:00", "fecha": "23:00"}
    ]'::jsonb,
    2000,
    'pix@lojademo.com.br'
  )
  on conflict (slug) do nothing
  returning id into v_loja;

  if v_loja is null then
    raise notice 'A loja "demo" já existe; seed ignorado.';
    return;
  end if;

  -- Categorias
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Açaí', 1) returning id into v_acai;
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Hambúrgueres', 2) returning id into v_burguer;
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Bebidas', 3) returning id into v_bebidas;

  -- Açaí no copo: tamanho obrigatório e até 4 complementos
  insert into public.itens (loja_id, categoria_id, nome, descricao, preco_centavos, ordem)
  values (v_loja, v_acai, 'Açaí no copo', 'Açaí cremoso batido na hora. Escolha o tamanho e os complementos.', 1400, 1)
  returning id into v_item;

  insert into public.grupos_opcoes (loja_id, item_id, nome, minimo, maximo, ordem)
  values (v_loja, v_item, 'Tamanho', 1, 1, 1) returning id into v_grupo;
  insert into public.opcoes (loja_id, grupo_id, nome, preco_extra_centavos, ordem) values
    (v_loja, v_grupo, '300 ml', 0, 1),
    (v_loja, v_grupo, '500 ml', 600, 2),
    (v_loja, v_grupo, '700 ml', 1200, 3);

  insert into public.grupos_opcoes (loja_id, item_id, nome, minimo, maximo, ordem)
  values (v_loja, v_item, 'Complementos', 0, 4, 2) returning id into v_grupo;
  insert into public.opcoes (loja_id, grupo_id, nome, preco_extra_centavos, ordem) values
    (v_loja, v_grupo, 'Granola', 0, 1),
    (v_loja, v_grupo, 'Banana', 0, 2),
    (v_loja, v_grupo, 'Leite em pó', 200, 3),
    (v_loja, v_grupo, 'Leite condensado', 200, 4),
    (v_loja, v_grupo, 'Paçoca', 200, 5),
    (v_loja, v_grupo, 'Morango', 300, 6);

  -- X-Burguer: ponto da carne obrigatório e até 3 adicionais
  insert into public.itens (loja_id, categoria_id, nome, descricao, preco_centavos, ordem)
  values (v_loja, v_burguer, 'X-Burguer', 'Pão brioche, hambúrguer de 150 g, queijo prato e molho da casa.', 2400, 1)
  returning id into v_item;

  insert into public.grupos_opcoes (loja_id, item_id, nome, minimo, maximo, ordem)
  values (v_loja, v_item, 'Ponto da carne', 1, 1, 1) returning id into v_grupo;
  insert into public.opcoes (loja_id, grupo_id, nome, ordem) values
    (v_loja, v_grupo, 'Mal passado', 1),
    (v_loja, v_grupo, 'Ao ponto', 2),
    (v_loja, v_grupo, 'Bem passado', 3);

  insert into public.grupos_opcoes (loja_id, item_id, nome, minimo, maximo, ordem)
  values (v_loja, v_item, 'Adicionais', 0, 3, 2) returning id into v_grupo;
  insert into public.opcoes (loja_id, grupo_id, nome, preco_extra_centavos, ordem) values
    (v_loja, v_grupo, 'Bacon', 400, 1),
    (v_loja, v_grupo, 'Queijo extra', 300, 2),
    (v_loja, v_grupo, 'Ovo', 250, 3);

  insert into public.itens (loja_id, categoria_id, nome, descricao, preco_centavos, ordem) values
    (v_loja, v_burguer, 'Smash duplo', 'Dois smash de 90 g, cheddar e cebola caramelizada.', 3200, 2),
    (v_loja, v_burguer, 'X-Salada', 'Hambúrguer de 150 g, queijo, alface, tomate e maionese.', 2600, 3);

  -- Bebidas (o suco aparece como esgotado)
  insert into public.itens (loja_id, categoria_id, nome, descricao, preco_centavos, esgotado, ordem) values
    (v_loja, v_bebidas, 'Refrigerante lata', '350 ml', 600, false, 1),
    (v_loja, v_bebidas, 'Suco natural', '500 ml, sabor do dia', 900, true, 2),
    (v_loja, v_bebidas, 'Água mineral', '500 ml', 400, false, 3);

  -- Bairros e taxas de entrega
  insert into public.bairros (loja_id, nome, taxa_centavos) values
    (v_loja, 'Ponta Verde', 600),
    (v_loja, 'Pajuçara', 600),
    (v_loja, 'Jatiúca', 700),
    (v_loja, 'Farol', 800),
    (v_loja, 'Centro', 800);
end;
$$;
