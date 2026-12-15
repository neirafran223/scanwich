import { z } from "zod";
import { ALERGENOS } from "@/lib/alergenos";

export const idSchema = z.string().uuid();

export const categoriaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre de la categoría.")
    .max(60, "El nombre de la categoría es muy largo."),
});

export const platoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre del plato.")
    .max(80, "El nombre del plato es muy largo."),
  descripcion: z
    .string()
    .trim()
    .max(300, "La descripción es muy larga (máximo 300 caracteres)."),
  precio: z.coerce
    .number()
    .int("El precio debe ser un número entero, sin decimales.")
    .min(0, "El precio no puede ser negativo.")
    .max(1000000, "El precio es demasiado alto."),
  alergenos: z.array(z.enum(ALERGENOS)),
});
