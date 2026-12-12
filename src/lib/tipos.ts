// Tipos do domínio, espelhando supabase/migrations.
// Valores em dinheiro sempre em centavos.

export type FormaPagamento = "pix" | "dinheiro" | "cartao";

export type FaixaHorario = {
  /** 0 = domingo ... 6 = sábado */
  dia: number;
  /** "HH:MM" no fuso America/Maceio */
  abre: string;
  fecha: string;
};

export type Loja = {
  id: string;
  slug: string;
  nome: string;
  logo_url: string | null;
  whatsapp: string;
  horarios: FaixaHorario[];
  aberta_manual: boolean | null;
  pedido_minimo_centavos: number;
  formas_pagamento: FormaPagamento[];
  chave_pix: string | null;
  /** Cidade de quem recebe o Pix (BR Code). */
  cidade: string;
};

export type Opcao = {
  id: string;
  nome: string;
  preco_extra_centavos: number;
  esgotado: boolean;
  ordem: number;
};

export type GrupoOpcoes = {
  id: string;
  nome: string;
  minimo: number;
  maximo: number;
  ordem: number;
  opcoes: Opcao[];
};

export type Item = {
  id: string;
  nome: string;
  descricao: string;
  preco_centavos: number;
  foto_url: string | null;
  esgotado: boolean;
  ordem: number;
  grupos_opcoes: GrupoOpcoes[];
};

export type Categoria = {
  id: string;
  nome: string;
  ordem: number;
  itens: Item[];
};

export type Bairro = {
  id: string;
  nome: string;
  taxa_centavos: number;
};

export type Cardapio = {
  loja: Loja;
  categorias: Categoria[];
  bairros: Bairro[];
};
