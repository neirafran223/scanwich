export type Categoria = {
  id: string;
  name: string;
  position: number;
};

export type Plato = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  allergens: string[];
  available: boolean;
  position: number;
};
