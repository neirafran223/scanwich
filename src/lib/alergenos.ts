export const ALERGENOS = [
  "gluten",
  "lácteos",
  "huevo",
  "maní",
  "frutos secos",
  "pescado",
  "mariscos",
  "soya",
  "sésamo",
] as const;

export type Alergeno = (typeof ALERGENOS)[number];
