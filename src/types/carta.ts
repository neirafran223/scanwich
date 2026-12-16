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
  photo_url: string | null;
  allergens: string[];
  available: boolean;
  position: number;
};

// Lo que ve el cliente en la carta pública
export type PlatoPublico = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  photo_url: string | null;
  allergens: string[];
  available: boolean;
};

export type CategoriaPublica = {
  id: string;
  name: string;
  platos: PlatoPublico[];
};
